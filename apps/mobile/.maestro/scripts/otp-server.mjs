#!/usr/bin/env node
// Test-only helper for the Maestro sign-up flow. Serves the newest OTP the local API printed, so
// a flow can finish phone verification without reading an SMS.
//
// How it works: the API with SMS_PROVIDER=console writes "[dev sms] OTP for +91******1234: 123456"
// to stdout (and refuses that provider on staging and production, see apps/api/src/config/env.ts).
// Start the API with its output redirected to a file and point this script at that file:
//
//   OTP_LOG=apps/mobile/.maestro/.state/api.log node apps/mobile/.maestro/scripts/otp-server.mjs
//
// GET /otp?last4=0001 answers with the six digits on one line, waiting up to OTP_WAIT_MS for the
// code to appear. It listens on 127.0.0.1 only and has no write endpoints. It adds nothing to the
// API, so there is no code path in the product that can reveal or fix an OTP.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const logPath = process.env.OTP_LOG;
if (!logPath) {
  process.stderr.write('OTP_LOG is not set (path to the API stdout log)\n');
  process.exit(2);
}
const port = Number(process.env.OTP_PORT ?? 8099);
const waitMs = Number(process.env.OTP_WAIT_MS ?? 10_000);
const LINE = /\[dev sms\] OTP for \S*?(\d{4}): (\d{4,8})\s*$/gm;

async function newestCode(last4) {
  let text = '';
  try {
    text = await readFile(logPath, 'utf8');
  } catch {
    return null;
  }
  let found = null;
  for (const match of text.matchAll(LINE)) {
    if (match[1] === last4) found = match[2];
  }
  return found;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  if (req.method !== 'GET' || url.pathname !== '/otp') {
    res.writeHead(404).end('not found');
    return;
  }
  const last4 = url.searchParams.get('last4') ?? '';
  if (!/^\d{4}$/.test(last4)) {
    res.writeHead(400).end('last4 must be 4 digits');
    return;
  }
  const deadline = Date.now() + waitMs;
  for (;;) {
    const code = await newestCode(last4);
    if (code) {
      res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' }).end(code);
      return;
    }
    if (Date.now() >= deadline) break;
    await sleep(250);
  }
  res.writeHead(404).end(`no OTP for ...${last4} in ${logPath}`);
});

server.listen(port, '127.0.0.1', () => {
  process.stdout.write(`otp helper on http://127.0.0.1:${port}/otp (reading ${logPath})\n`);
});
