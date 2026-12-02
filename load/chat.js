// Chat, over REST and over the socket. Each VU is a buyer that opens (or reuses) its one
// conversation with BUSINESS_ID, sends a few messages with POST /v1/conversations/:id/messages,
// reads the thread back, then opens a Socket.IO connection and sends messages through it,
// timing every acknowledgement.
//
// k6 has no Socket.IO client, so this speaks the protocol directly (Engine.IO v4 over a
// WebSocket): "0{...}" open, "40{auth}" connect, "42<id>[event, payload]" emit with an
// acknowledgement id, "43<id>[ack]" acknowledgement, "2"/"3" ping and pong.
import http from 'k6/http';
import { check, sleep } from 'k6';
import { WebSocket } from 'k6/websockets';
import { Counter, Rate, Trend } from 'k6/metrics';
import { BUDGET } from './lib/budgets.js';
import { BASE_URL, authHeaders, okOrLimited, rateLimited, readUsers, signIn } from './lib/env.js';

const BUSINESS_ID = __ENV.BUSINESS_ID;
if (!BUSINESS_ID) {
  throw new Error('Set BUSINESS_ID to a business on staging that the test accounts may message');
}

const VUS = Number(__ENV.CHAT_VUS || 100);
const DURATION = __ENV.DURATION || '5m';
const SOCKET_MESSAGES = Number(__ENV.SOCKET_MESSAGES || 10);
// One message a second stays far inside the per-user limit of 30 sends per 10 s (backend spec).
const MESSAGE_GAP_MS = 1000;

const ackLatency = new Trend('chat_ack_ms', true);
const acked = new Rate('chat_acked');
const socketErrors = new Counter('chat_socket_errors');

export const options = {
  scenarios: {
    chat: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { target: VUS, duration: '1m' },
        { target: VUS, duration: DURATION },
        { target: 0, duration: '30s' },
      ],
      gracefulRampDown: '30s',
    },
  },
  thresholds: {
    // Chat delivery under 1 s (product spec): measured as the time to the server's acknowledgement.
    chat_ack_ms: [`p(95)<${BUDGET.chatDeliveryMs}`],
    chat_acked: ['rate>0.99'],
    'http_req_duration{name:chat_list}': [`p(95)<${BUDGET.readP95Ms}`],
    'http_req_duration{name:chat_messages}': [`p(95)<${BUDGET.readP95Ms}`],
    'http_req_duration{name:chat_send}': [`p(95)<${BUDGET.chatRestWriteP95Ms}`],
    http_req_failed: [`rate<${BUDGET.maxFailedRate}`],
    checks: ['rate>0.99'],
  },
  setupTimeout: '10m',
};

http.setResponseCallback(okOrLimited);

export function setup() {
  return { tokens: signIn(readUsers()) };
}

const json = { 'content-type': 'application/json' };

function uuid() {
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 36; i += 1) {
    if (i === 8 || i === 13 || i === 18 || i === 23) out += '-';
    else if (i === 14) out += '4';
    else if (i === 19) out += hex[8 + Math.floor(Math.random() * 4)];
    else out += hex[Math.floor(Math.random() * 16)];
  }
  return out;
}

function restPhase(token) {
  const auth = authHeaders(token).headers;
  const opened = http.post(
    `${BASE_URL}/v1/conversations`,
    JSON.stringify({ businessId: BUSINESS_ID }),
    { headers: { ...auth, ...json }, tags: { name: 'chat_open' } },
  );
  const ok = check(opened, { 'conversation opened': (r) => r.status === 200 || r.status === 201 });
  if (!ok) return null;
  const id = opened.json('id');

  const list = http.get(`${BASE_URL}/v1/conversations?limit=20`, {
    headers: auth,
    tags: { name: 'chat_list' },
  });
  check(list, { 'list 200': (r) => r.status === 200 || r.status === 429 });

  for (let i = 0; i < 3; i += 1) {
    const sent = http.post(
      `${BASE_URL}/v1/conversations/${id}/messages`,
      JSON.stringify({ type: 'text', body: `load test ${__VU}-${__ITER}-${i}` }),
      { headers: { ...auth, ...json, 'idempotency-key': uuid() }, tags: { name: 'chat_send' } },
    );
    if (sent.status === 429) rateLimited.add(1);
    else check(sent, { 'send 201': (r) => r.status === 201 });
    sleep(1);
  }

  const messages = http.get(`${BASE_URL}/v1/conversations/${id}/messages?limit=20`, {
    headers: auth,
    tags: { name: 'chat_messages' },
  });
  check(messages, { 'messages 200': (r) => r.status === 200 || r.status === 429 });
  return id;
}

function socketPhase(token, conversationId) {
  const url = `${BASE_URL.replace(/^http/, 'ws')}/v1/ws/?EIO=4&transport=websocket`;
  const socket = new WebSocket(url);
  const pending = new Map();
  let nextAck = 1;
  let sent = 0;
  let timer = null;

  const send = () => {
    if (sent >= SOCKET_MESSAGES) {
      socket.close();
      return;
    }
    const ackId = nextAck++;
    sent += 1;
    pending.set(ackId, Date.now());
    const payload = {
      conversationId,
      clientId: uuid(),
      type: 'text',
      body: `socket ${__VU}-${__ITER}-${sent}`,
    };
    socket.send(`42${ackId}${JSON.stringify(['message:send', payload])}`);
  };

  socket.onmessage = (event) => {
    const frame = String(event.data);
    if (frame === '2') {
      socket.send('3');
    } else if (frame.startsWith('0')) {
      socket.send(`40${JSON.stringify({ token })}`);
    } else if (frame.startsWith('40')) {
      send();
      timer = setInterval(send, MESSAGE_GAP_MS);
    } else if (frame.startsWith('44')) {
      // The handshake was refused (unauthorized, too many connections, ...).
      socketErrors.add(1);
      socket.close();
    } else {
      const ack = /^43(\d+)([\s\S]*)$/.exec(frame);
      if (ack) {
        const started = pending.get(Number(ack[1]));
        pending.delete(Number(ack[1]));
        if (started !== undefined) ackLatency.add(Date.now() - started);
        const body = JSON.parse(ack[2])[0];
        acked.add(Boolean(body && body.ok));
      }
    }
  };
  socket.onerror = () => socketErrors.add(1);
  // A connection that never opens or never finishes must not hold the VU for the whole run.
  setTimeout(() => socket.close(), (SOCKET_MESSAGES + 20) * 1000);
  socket.onclose = () => {
    if (timer) clearInterval(timer);
    // Whatever is still waiting never got its acknowledgement.
    pending.forEach(() => acked.add(false));
  };
}

export default function (data) {
  // Accounts hold at most 10 sockets each, so keep CHAT_VUS at or below 10 times the accounts.
  const token = data.tokens[(__VU - 1) % data.tokens.length];
  const conversationId = restPhase(token);
  if (conversationId) socketPhase(token, conversationId);
  sleep(5);
}
