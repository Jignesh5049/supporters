import { execFile } from 'node:child_process';
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { MEDIA_LIMITS } from '@supporters/shared';
import { MediaRejectedError } from './media-processor';

/** What `VideoProcessor.process` is given: a local file the job already downloaded and checked. */
export interface VideoToProcess {
  /** The uploaded file. A path the server made; never anything a client chose. */
  inputPath: string;
  /** An empty directory the processor writes its two files into. */
  outputDir: string;
}

export interface ProcessedVideo {
  /** The web/mobile copy: MP4, H.264 + AAC, capped resolution and bitrate, `faststart`. */
  videoPath: string;
  /** A JPEG still. */
  posterPath: string;
  durationSec: number;
  width: number;
  height: number;
}

/**
 * Turns an uploaded video into the files that are stored and served (backend spec, Security:
 * Uploads). Throws `MediaRejectedError` for a video that must be refused, anything else for a
 * failure that is worth retrying.
 */
export interface VideoProcessor {
  process(video: VideoToProcess): Promise<ProcessedVideo>;
}

export interface VideoProbe {
  durationSec: number;
  width: number;
  height: number;
  videoCodec: string;
  hasAudio: boolean;
}

interface FfprobeStream {
  codec_type?: string;
  codec_name?: string;
  width?: number;
  height?: number;
  disposition?: { attached_pic?: number };
}
interface FfprobeOutput {
  format?: { format_name?: string; duration?: string };
  streams?: FfprobeStream[];
}

/** Video codecs the product spec allows (H.264 or HEVC); both are decoded, only H.264 is stored. */
const ALLOWED_CODECS = new Set(['h264', 'hevc']);
const MAX_STREAMS = 16;

/** Never changes between runs, and never contains anything a client sent. */
const INPUT_FLAGS = [
  // The demuxer is fixed: the file is parsed as MP4/MOV and nothing else, so playlists
  // (HLS, concat, ...) that could point at other files or URLs are never interpreted...
  '-f',
  'mov',
  // ...and even so, ffmpeg may only open local files, never http(s), tcp, ftp, ...
  '-protocol_whitelist',
  'file',
] as const;

/** Output file size cap for ffmpeg itself, so a runaway encode can't fill the disk. */
const OUTPUT_MAX_BYTES = MEDIA_LIMITS.videoMaxBytes;

interface RunResult {
  stdout: string;
}

/**
 * Runs a binary with an argument array: no shell, so nothing is ever interpreted, with a hard
 * timeout (SIGKILL) and a small output buffer. Rejects with a `MediaRejectedError` when the
 * program rejected the input or ran out of time, and with a plain error when the machine is at
 * fault (binary missing, killed by the OOM killer), which the job retries.
 */
function run(binary: string, args: string[], timeoutSec: number): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    execFile(
      binary,
      args,
      {
        timeout: timeoutSec * 1000,
        killSignal: 'SIGKILL',
        maxBuffer: 4 * 1024 * 1024,
        windowsHide: true,
        // PATH only, so the process can't be steered by whatever the worker's environment holds.
        env: { PATH: process.env.PATH ?? '' },
      },
      (error, stdout) => {
        if (!error) {
          resolve({ stdout });
          return;
        }
        const failure = error as NodeJS.ErrnoException & { killed?: boolean; signal?: string };
        if (failure.killed && failure.signal === 'SIGKILL') {
          reject(new MediaRejectedError('timeout'));
          return;
        }
        // A number is the program's own exit status: it looked at the file and refused it.
        if (typeof failure.code === 'number') {
          reject(new MediaRejectedError('corrupt'));
          return;
        }
        reject(new Error(`${binary} could not run: ${failure.message.slice(0, 200)}`));
      },
    );
  });
}

/** Even-sized scale that fits the longer side into the cap and never enlarges. */
const SCALE_FILTER = (() => {
  const cap = MEDIA_LIMITS.videoOutputMaxSidePx;
  return `scale=w='if(gt(iw,ih),min(${cap},iw),-2)':h='if(gt(iw,ih),-2,min(${cap},ih))'`;
})();

/** Checks a probe result against the limits. Exported for tests. */
export function validateProbe(raw: unknown): VideoProbe {
  const probe = raw as FfprobeOutput | null;
  const formats = (probe?.format?.format_name ?? '').split(',');
  if (!formats.includes('mp4') && !formats.includes('mov')) {
    throw new MediaRejectedError('video_unsupported');
  }
  const streams = probe?.streams ?? [];
  if (streams.length === 0 || streams.length > MAX_STREAMS) throw new MediaRejectedError('corrupt');
  const video = streams.find(
    (stream) => stream.codec_type === 'video' && !stream.disposition?.attached_pic,
  );
  if (!video) throw new MediaRejectedError('video_unsupported');
  if (!ALLOWED_CODECS.has(video.codec_name ?? ''))
    throw new MediaRejectedError('video_unsupported');

  const width = Number(video.width);
  const height = Number(video.height);
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 2 || height < 2) {
    throw new MediaRejectedError('corrupt');
  }
  if (
    width > MEDIA_LIMITS.videoMaxSidePx ||
    height > MEDIA_LIMITS.videoMaxSidePx ||
    width * height > MEDIA_LIMITS.videoMaxPixels
  ) {
    throw new MediaRejectedError('video_too_large_dimensions');
  }

  const durationSec = Number(probe?.format?.duration);
  if (!Number.isFinite(durationSec) || durationSec <= 0) throw new MediaRejectedError('corrupt');
  if (durationSec > MEDIA_LIMITS.videoMaxSeconds + MEDIA_LIMITS.videoDurationToleranceSec) {
    throw new MediaRejectedError('video_too_long');
  }
  return {
    durationSec,
    width,
    height,
    videoCodec: video.codec_name ?? '',
    hasAudio: streams.some((stream) => stream.codec_type === 'audio'),
  };
}

export interface FfmpegOptions {
  /** Binary names or absolute paths. Operator-set (environment), never client-set. */
  ffmpegPath?: string;
  ffprobePath?: string;
  /** x264 and filter threads: bounds the CPU the encode takes on the shared t4g instance. */
  threads?: number;
}

/**
 * ffmpeg/ffprobe as child processes. Every argument is a literal or a number derived from the
 * probe; the only variable strings are two paths the job built inside its own temp directory.
 * The output never keeps anything of the original but its pictures and sound: all metadata,
 * chapters and extra streams (subtitles, data, a second video) are dropped, so GPS tags in the
 * file's `udta`/`meta` boxes don't survive.
 */
export class FfmpegVideoProcessor implements VideoProcessor {
  private readonly ffmpeg: string;
  private readonly ffprobe: string;
  private readonly threads: string;

  constructor({ ffmpegPath = 'ffmpeg', ffprobePath = 'ffprobe', threads = 2 }: FfmpegOptions = {}) {
    this.ffmpeg = ffmpegPath;
    this.ffprobe = ffprobePath;
    this.threads = String(threads);
  }

  async probe(inputPath: string): Promise<VideoProbe> {
    const { stdout } = await run(
      this.ffprobe,
      [
        '-v',
        'error',
        ...INPUT_FLAGS,
        '-print_format',
        'json',
        '-show_format',
        '-show_streams',
        '-i',
        inputPath,
      ],
      MEDIA_LIMITS.videoProbeTimeoutSec,
    );
    let parsed: unknown;
    try {
      parsed = JSON.parse(stdout);
    } catch {
      throw new MediaRejectedError('corrupt');
    }
    return validateProbe(parsed);
  }

  async process({ inputPath, outputDir }: VideoToProcess): Promise<ProcessedVideo> {
    const probe = await this.probe(inputPath);
    const videoPath = join(outputDir, 'web.mp4');
    const posterPath = join(outputDir, 'poster.jpg');

    await run(
      this.ffmpeg,
      [
        '-nostdin',
        '-hide_banner',
        '-loglevel',
        'error',
        ...INPUT_FLAGS,
        '-i',
        inputPath,
        // The first real video stream and the first audio stream, if any; nothing else.
        '-map',
        '0:v:0',
        '-map',
        '0:a:0?',
        '-map_metadata',
        '-1',
        '-map_chapters',
        '-1',
        // Hard stop at the limit, whatever the container claimed.
        '-t',
        String(MEDIA_LIMITS.videoMaxSeconds),
        '-vf',
        `${SCALE_FILTER},format=yuv420p`,
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-profile:v',
        'main',
        '-crf',
        '26',
        '-maxrate',
        `${MEDIA_LIMITS.videoOutputMaxKbps}k`,
        '-bufsize',
        `${MEDIA_LIMITS.videoOutputMaxKbps * 2}k`,
        '-threads',
        this.threads,
        '-filter_threads',
        '1',
        '-c:a',
        'aac',
        '-b:a',
        `${MEDIA_LIMITS.videoAudioKbps}k`,
        '-ac',
        '2',
        '-movflags',
        '+faststart',
        '-fs',
        String(OUTPUT_MAX_BYTES),
        '-f',
        'mp4',
        '-y',
        videoPath,
      ],
      MEDIA_LIMITS.videoTranscodeTimeoutSec,
    );
    const output = await stat(videoPath).catch(() => null);
    if (!output || output.size === 0) throw new MediaRejectedError('corrupt');

    await this.poster(inputPath, posterPath, probe.durationSec);
    return { videoPath, posterPath, durationSec: probe.durationSec, ...fit(probe) };
  }

  /** One frame from about the one-second mark (or the middle of a shorter clip). */
  private async poster(inputPath: string, posterPath: string, durationSec: number) {
    const frameAt = async (seconds: number) => {
      await run(
        this.ffmpeg,
        [
          '-nostdin',
          '-hide_banner',
          '-loglevel',
          'error',
          '-ss',
          seconds.toFixed(2),
          ...INPUT_FLAGS,
          '-i',
          inputPath,
          '-map',
          '0:v:0',
          '-map_metadata',
          '-1',
          '-frames:v',
          '1',
          '-vf',
          `${SCALE_FILTER},format=yuvj420p`,
          '-q:v',
          '4',
          '-f',
          'image2',
          '-update',
          '1',
          '-y',
          posterPath,
        ],
        MEDIA_LIMITS.videoPosterTimeoutSec,
      );
      const written = await stat(posterPath).catch(() => null);
      return written !== null && written.size > 0;
    };
    if (await frameAt(Math.min(1, durationSec / 2))) return;
    // Seeking past the last frame writes nothing; the first frame always exists.
    if (!(await frameAt(0))) throw new MediaRejectedError('corrupt');
  }
}

/** The stored dimensions: the input's, shrunk to the cap the same way the filter does. */
function fit({ width, height }: VideoProbe) {
  const cap = MEDIA_LIMITS.videoOutputMaxSidePx;
  const scale = Math.min(1, cap / Math.max(width, height));
  const even = (n: number) => Math.max(2, 2 * Math.round((n * scale) / 2));
  return { width: even(width), height: even(height) };
}
