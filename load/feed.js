// Feed: the signed-in home feed, paged the way the apps page it (20 items, then the cursor).
// Signed-in users are limited per user (600/min), guests per IP (300/min), so the load comes from
// real accounts. Use at least ceil(FEED_RPS / 8) accounts or the per-user limit shows up as 429s.
import http from 'k6/http';
import { check } from 'k6';
import { BUDGET } from './lib/budgets.js';
import { BASE_URL, authHeaders, okOrLimited, rateLimited, readUsers, signIn } from './lib/env.js';

const RATE = Number(__ENV.FEED_RPS || BUDGET.peakRps / 2);
const DURATION = __ENV.DURATION || '5m';

export const options = {
  scenarios: {
    feed: {
      executor: 'ramping-arrival-rate',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: 50,
      maxVUs: 200,
      stages: [
        { target: RATE, duration: '1m' },
        { target: RATE, duration: DURATION },
        { target: 0, duration: '30s' },
      ],
    },
  },
  thresholds: {
    // The spec's budget: p95 under 300 ms for reads.
    'http_req_duration{name:feed}': [`p(95)<${BUDGET.readP95Ms}`],
    http_req_failed: [`rate<${BUDGET.maxFailedRate}`],
    checks: ['rate>0.99'],
    rate_limited: ['count<50'],
  },
  setupTimeout: '10m',
};

http.setResponseCallback(okOrLimited);

export function setup() {
  return { tokens: signIn(readUsers()) };
}

export default function (data) {
  const token = data.tokens[(__VU + __ITER) % data.tokens.length];
  const first = http.get(`${BASE_URL}/v1/feed?limit=20`, {
    ...authHeaders(token),
    tags: { name: 'feed' },
  });
  if (first.status === 429) {
    rateLimited.add(1);
    return;
  }
  check(first, {
    'feed 200': (r) => r.status === 200,
    'feed has items': (r) => Array.isArray(r.json('data')),
  });
  const cursor = first.status === 200 ? first.json('nextCursor') : null;
  if (cursor) {
    const next = http.get(`${BASE_URL}/v1/feed?limit=20&cursor=${encodeURIComponent(cursor)}`, {
      ...authHeaders(token),
      tags: { name: 'feed' },
    });
    if (next.status === 429) rateLimited.add(1);
    else check(next, { 'feed page 2 200': (r) => r.status === 200 });
  }
}
