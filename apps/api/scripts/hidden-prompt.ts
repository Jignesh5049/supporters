import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

/**
 * Reads lines without echoing them. Lines come from readline's buffered
 * iterator, so piped input (several lines at once) isn't lost between questions.
 */
export function hiddenPrompter() {
  // Readline echoes typed characters to `output`; drop them all.
  const output = new Writable({ write: (_chunk, _encoding, callback) => callback() });
  const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
  const lines = rl[Symbol.asyncIterator]();
  return {
    async ask(question: string): Promise<string> {
      process.stdout.write(question);
      const line = await lines.next();
      process.stdout.write('\n');
      if (line.done) throw new Error('No input');
      return line.value;
    },
    close: () => rl.close(),
  };
}
