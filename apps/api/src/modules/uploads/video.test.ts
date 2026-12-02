import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MEDIA_LIMITS, UPLOAD_FAILURE_MESSAGES } from '@supporters/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  type TestContext,
  createTestApp,
  prisma,
  registerMobile,
  resetState,
} from '../../test/helpers';
import {
  MP4,
  completeUpload,
  emptyBucket,
  getUpload,
  keysUnder,
  objectBytes,
  objectCacheControl,
  objectExists,
  processedUpload,
  putFile,
  testStorage,
} from '../../test/media';
import { MediaJobs } from './media-jobs';
import { MediaRejectedError, SharpMediaProcessor } from './media-processor';
import { FfmpegVideoProcessor, type VideoProcessor, validateProbe } from './video-processor';

const hasTool = (name: string) => spawnSync(name, ['-version']).status === 0;
const hasFfmpeg = hasTool('ffmpeg') && hasTool('ffprobe');
const hasEncoder = (name: string) =>
  hasFfmpeg &&
  spawnSync('ffmpeg', ['-hide_banner', '-encoders']).stdout.toString().includes(` ${name} `);

let ctx: TestContext;
let scratch: string;
let samples: string;

beforeAll(async () => {
  ctx = await createTestApp();
  samples = await mkdtemp(join(tmpdir(), 'video-samples-'));
});
afterAll(async () => {
  await ctx.app.close();
  await rm(samples, { recursive: true, force: true });
});
beforeEach(async () => {
  await resetState();
  await emptyBucket();
  scratch = await mkdtemp(join(tmpdir(), 'video-scratch-'));
});

/** A tiny synthetic clip made with ffmpeg itself (a test pattern and a tone). */
async function sample(
  name: string,
  { size = '160x90', seconds = 2, codec = 'libx264', audio = true, extra = [] as string[] } = {},
) {
  const path = join(samples, name);
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'lavfi',
      '-i',
      `testsrc=size=${size}:rate=10:duration=${seconds}`,
      ...(audio ? ['-f', 'lavfi', '-i', `sine=frequency=440:duration=${seconds}`] : []),
      '-c:v',
      codec,
      '-pix_fmt',
      'yuv420p',
      ...(audio ? ['-c:a', 'aac'] : []),
      '-metadata',
      'location=+19.0760+072.8777/',
      '-metadata',
      'title=SecretTitle-9000',
      ...extra,
      path,
    ],
    { stdio: 'pipe' },
  );
  return readFile(path);
}

const probeJson = (bytes: Buffer, name: string) =>
  writeFile(join(samples, name), bytes).then(
    () =>
      JSON.parse(
        execFileSync('ffprobe', [
          '-v',
          'error',
          '-print_format',
          'json',
          '-show_format',
          '-show_streams',
          join(samples, name),
        ]).toString(),
      ) as {
        format: { duration: string; tags?: Record<string, string> };
        streams: { codec_type: string; codec_name: string; width?: number; height?: number }[];
      },
  );

describe('validateProbe', () => {
  const good = {
    format: { format_name: 'mov,mp4,m4a,3gp,3g2,mj2', duration: '12.5' },
    streams: [
      { codec_type: 'video', codec_name: 'h264', width: 1080, height: 1920 },
      { codec_type: 'audio', codec_name: 'aac' },
    ],
  };
  const reason = (probe: unknown) => {
    try {
      validateProbe(probe);
    } catch (error) {
      return error instanceof MediaRejectedError ? error.reason : 'other';
    }
    return null;
  };
  const withFormat = (format: object) => ({ ...good, format: { ...good.format, ...format } });
  const withVideo = (video: object) => ({
    ...good,
    streams: [{ ...good.streams[0], ...video }, good.streams[1]],
  });

  it('accepts H.264 and HEVC within the limits', () => {
    expect(validateProbe(good)).toMatchObject({ durationSec: 12.5, width: 1080, hasAudio: true });
    expect(reason(withVideo({ codec_name: 'hevc' }))).toBeNull();
    expect(reason(withFormat({ duration: String(MEDIA_LIMITS.videoMaxSeconds + 0.2) }))).toBeNull();
  });

  it('refuses what the spec does not allow', () => {
    expect(reason(withFormat({ duration: '60.6' }))).toBe('video_too_long');
    expect(reason(withFormat({ duration: 'N/A' }))).toBe('corrupt');
    expect(reason(withFormat({ format_name: 'matroska,webm' }))).toBe('video_unsupported');
    expect(reason(withFormat({ format_name: 'hls' }))).toBe('video_unsupported');
    expect(reason(withVideo({ codec_name: 'vp9' }))).toBe('video_unsupported');
    expect(reason(withVideo({ codec_name: 'mjpeg', disposition: { attached_pic: 1 } }))).toBe(
      'video_unsupported',
    );
    expect(reason(withVideo({ width: 4200 }))).toBe('video_too_large_dimensions');
    expect(reason(withVideo({ width: 4096, height: 4096 }))).toBe('video_too_large_dimensions');
    expect(reason(withVideo({ width: 0 }))).toBe('corrupt');
    expect(reason({ format: good.format, streams: [{ codec_type: 'audio' }] })).toBe(
      'video_unsupported',
    );
    expect(reason(null)).toBe('video_unsupported');
  });
});

describe('the media job for videos, with a fake processor', () => {
  const fake = (process: VideoProcessor['process']): VideoProcessor => ({ process });
  const writes: VideoProcessor = fake(async ({ outputDir }) => {
    await writeFile(join(outputDir, 'web.mp4'), Buffer.alloc(300, 7));
    await writeFile(join(outputDir, 'poster.jpg'), Buffer.alloc(40, 9));
    return {
      videoPath: join(outputDir, 'web.mp4'),
      posterPath: join(outputDir, 'poster.jpg'),
      durationSec: 3,
      width: 160,
      height: 90,
    };
  });
  // The scratch directory is injected so the tests can see that nothing is left in it.
  const jobsWith = (processor: VideoProcessor) =>
    new MediaJobs(
      prisma,
      testStorage(ctx),
      new SharpMediaProcessor(),
      processor,
      ctx.app.log,
      scratch,
    );

  async function uploadVideo() {
    const session = await registerMobile(ctx);
    const { id } = await putFile(ctx, session, 'post', 'video/mp4', MP4);
    await completeUpload(ctx, session, id);
    return { session, id };
  }

  it('stores the web copy and poster under fresh keys, then swaps the upload to ready', async () => {
    const { session, id } = await uploadVideo();
    const before = await prisma.upload.findUniqueOrThrow({ where: { id } });
    expect(before.key).toMatch(/\/video\.mp4$/);

    expect(await jobsWith(writes).run(id, { isFinalAttempt: false })).toBe('ready');

    const ready = (await getUpload(ctx, session, id)).json();
    expect(ready).toMatchObject({ status: 'ready', contentType: 'video/mp4', size: 300 });
    expect(ready.url).toMatch(/\/public\/post\/.+\/web\.mp4$/);
    expect(ready.posterUrl).toBe(ready.url.replace(/web\.mp4$/, 'poster.jpg'));
    const row = await prisma.upload.findUniqueOrThrow({ where: { id } });
    expect(row.key).not.toBe(before.key);
    // The client's file is gone; the processed files carry a long cache lifetime.
    expect(await objectExists(before.key)).toBe(false);
    expect(await objectBytes(row.key)).toEqual(Buffer.alloc(300, 7));
    expect(await objectCacheControl(row.key)).toContain('immutable');
    expect((await keysUnder('public/post/')).sort()).toEqual(
      [row.key, row.key.replace('web.mp4', 'poster.jpg')].sort(),
    );
    expect(await readdir(scratch)).toEqual([]);
  });

  it('fails the upload at once, and deletes its files, when the video must be refused', async () => {
    const { session, id } = await uploadVideo();
    const refuses = fake(() => Promise.reject(new MediaRejectedError('video_too_long')));
    expect(await jobsWith(refuses).run(id, { isFinalAttempt: false })).toBe('failed');
    expect((await getUpload(ctx, session, id)).json()).toMatchObject({
      status: 'failed',
      failureReason: 'video_too_long',
      failureMessage: UPLOAD_FAILURE_MESSAGES.video_too_long,
      url: null,
      posterUrl: null,
    });
    expect(await keysUnder('public/post/')).toEqual([]);
    expect(await readdir(scratch)).toEqual([]);
  });

  it('retries a processing error, and fails the upload on the last attempt', async () => {
    const { session, id } = await uploadVideo();
    const breaks = fake(() => Promise.reject(new Error('ffmpeg could not run')));
    await expect(jobsWith(breaks).run(id, { isFinalAttempt: false })).rejects.toThrow('ffmpeg');
    expect((await getUpload(ctx, session, id)).json().status).toBe('processing');
    expect(await readdir(scratch)).toEqual([]);

    expect(await jobsWith(breaks).run(id, { isFinalAttempt: true })).toBe('failed');
    expect((await getUpload(ctx, session, id)).json()).toMatchObject({
      status: 'failed',
      failureReason: 'processing_error',
    });
    expect(await keysUnder('public/post/')).toEqual([]);
  });

  it('is safe to run again after a partial run', async () => {
    const { id } = await uploadVideo();
    await jobsWith(writes).run(id, { isFinalAttempt: false });
    expect(await jobsWith(writes).run(id, { isFinalAttempt: false })).toBe('skipped');
    expect((await prisma.upload.findUniqueOrThrow({ where: { id } })).status).toBe('ready');
  });

  it('refuses an object that is not the size that was declared', async () => {
    const { id } = await uploadVideo();
    await prisma.upload.update({ where: { id }, data: { sizeBytes: MP4.length + 1 } });
    expect(await jobsWith(writes).run(id, { isFinalAttempt: false })).toBe('failed');
    expect((await prisma.upload.findUniqueOrThrow({ where: { id } })).failureReason).toBe(
      'content_mismatch',
    );
  });
});

describe.skipIf(!hasFfmpeg)('the media job for videos, with ffmpeg', () => {
  const run = async (_name: string, bytes: Buffer, purpose = 'post') => {
    const session = await registerMobile(ctx);
    const upload = await processedUpload(ctx, session, purpose, 'video/mp4', bytes);
    return { session, upload };
  };

  it('transcodes to a capped H.264/AAC MP4 with a poster and no metadata', async () => {
    const { upload } = await run('ok.mp4', await sample('ok.mp4', { size: '1920x1080' }));
    expect(upload).toMatchObject({ status: 'ready', contentType: 'video/mp4' });
    const row = await prisma.upload.findUniqueOrThrow({ where: { id: upload.id } });
    expect(row.key).toMatch(/\/web\.mp4$/);
    const stored = await objectBytes(row.key);
    expect(row.sizeBytes).toBe(stored.length);

    const probe = await probeJson(stored, 'stored.mp4');
    const video = probe.streams.find((stream) => stream.codec_type === 'video');
    expect(video).toMatchObject({ codec_name: 'h264', width: 1280, height: 720 });
    expect(probe.streams.find((stream) => stream.codec_type === 'audio')?.codec_name).toBe('aac');
    expect(Number(probe.format.duration)).toBeGreaterThan(1.5);
    expect(JSON.stringify(probe.format.tags ?? {})).not.toMatch(/SecretTitle|0\.0760|72\.8777/i);
    expect(stored.includes(Buffer.from('SecretTitle-9000'))).toBe(false);

    const poster = await objectBytes(row.key.replace('web.mp4', 'poster.jpg'));
    expect([...poster.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
    expect(upload.url).toMatch(/\/web\.mp4$/);
  });

  it('never enlarges a small video, and keeps portrait orientation', async () => {
    const { upload } = await run('p.mp4', await sample('p.mp4', { size: '90x160', audio: false }));
    const row = await prisma.upload.findUniqueOrThrow({ where: { id: upload.id } });
    const probe = await probeJson(await objectBytes(row.key), 'portrait.mp4');
    expect(probe.streams.find((s) => s.codec_type === 'video')).toMatchObject({
      width: 90,
      height: 160,
    });
    expect(probe.streams.some((s) => s.codec_type === 'audio')).toBe(false);
  });

  it.skipIf(!hasEncoder('libx265'))('accepts HEVC and stores H.264', async () => {
    const { upload } = await run(
      'h.mp4',
      await sample('h.mp4', { codec: 'libx265', extra: ['-tag:v', 'hvc1'] }),
    );
    expect(upload.status).toBe('ready');
    const row = await prisma.upload.findUniqueOrThrow({ where: { id: upload.id } });
    const probe = await probeJson(await objectBytes(row.key), 'hevc-out.mp4');
    expect(probe.streams.find((s) => s.codec_type === 'video')?.codec_name).toBe('h264');
  });

  it('rejects a video longer than the limit, whatever the client declared', async () => {
    const long = await sample('long.mp4', {
      size: '64x64',
      seconds: MEDIA_LIMITS.videoMaxSeconds + 5,
      audio: false,
    });
    const { upload } = await run('long.mp4', long);
    expect(upload).toMatchObject({ status: 'failed', failureReason: 'video_too_long' });
    expect(await keysUnder('public/post/')).toEqual([]);
  });

  it('rejects a video with too many pixels', async () => {
    const wide = await sample('wide.mp4', { size: '4200x64', seconds: 1, audio: false });
    const { upload } = await run('wide.mp4', wide);
    expect(upload).toMatchObject({ status: 'failed', failureReason: 'video_too_large_dimensions' });
  });

  it('rejects an unsupported codec', async () => {
    const mpeg4 = await sample('m4.mp4', { codec: 'mpeg4' });
    const { upload } = await run('m4.mp4', mpeg4);
    expect(upload).toMatchObject({ status: 'failed', failureReason: 'video_unsupported' });
  });

  it('rejects a file that only looks like an MP4', async () => {
    const { upload } = await run('fake.mp4', MP4);
    expect(upload).toMatchObject({ status: 'failed', failureReason: 'corrupt' });
  });

  it('never follows references inside the file', async () => {
    // An HLS playlist that points at a local file and a URL; the magic bytes are an MP4's, so it
    // passes `complete`, and the demuxer is fixed to MOV, so the playlist is never read.
    const playlist = Buffer.concat([
      MP4.subarray(0, 12),
      Buffer.from('\n#EXTM3U\n#EXTINF:1,\nhttp://127.0.0.1:9/x.ts\n/etc/passwd\n'),
    ]);
    const { upload } = await run('hls.mp4', playlist);
    expect(upload.status).toBe('failed');
  });

  it('maps a failing ffprobe to a refusal, not a hang', async () => {
    const processor = new FfmpegVideoProcessor({ ffprobePath: process.execPath });
    const dir = await mkdtemp(join(tmpdir(), 'video-timeout-'));
    try {
      // `node` is not ffprobe: it exits with an error status straight away.
      await writeFile(join(dir, 'in.mp4'), MP4);
      await expect(
        processor.process({ inputPath: join(dir, 'in.mp4'), outputDir: dir }),
      ).rejects.toBeInstanceOf(MediaRejectedError);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('retries when the binary is missing instead of blaming the file', async () => {
    const processor = new FfmpegVideoProcessor({ ffprobePath: '/nonexistent/ffprobe' });
    const dir = await mkdtemp(join(tmpdir(), 'video-missing-'));
    try {
      await writeFile(join(dir, 'in.mp4'), MP4);
      const error = await processor
        .process({ inputPath: join(dir, 'in.mp4'), outputDir: dir })
        .catch((e: unknown) => e);
      expect(error).toBeInstanceOf(Error);
      expect(error).not.toBeInstanceOf(MediaRejectedError);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
