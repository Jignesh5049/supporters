// Search and suggest. Both are public and limited to 60 requests a minute per IP, so one machine
// can send about 1 request a second of each before the API answers 429. SEARCH_RPS and
// SUGGEST_RPS default to just under that. To measure the search engine itself, run from several
// machines (one IP each) and raise the rates; see README, "Rate limits".
import http from 'k6/http';
import { check } from 'k6';
import { BUDGET } from './lib/budgets.js';
import { BASE_URL, okOrLimited, rateLimited } from './lib/env.js';

const SEARCH_RPS = Number(__ENV.SEARCH_RPS || 0.9);
const SUGGEST_RPS = Number(__ENV.SUGGEST_RPS || 0.9);
const DURATION = __ENV.DURATION || '5m';

const TERMS = (
  __ENV.TERMS || 'steel,packaging,textile,furniture,machinery,printing,organic,logistics'
)
  .split(',')
  .map((term) => term.trim())
  .filter(Boolean);
const TYPES = ['business', 'product', 'service'];

const arrival = (rate, exec) => ({
  executor: 'constant-arrival-rate',
  rate: Math.max(1, Math.round(rate * 60)),
  timeUnit: '1m',
  duration: DURATION,
  preAllocatedVUs: 5,
  maxVUs: 50,
  exec,
});

export const options = {
  scenarios: {
    search: arrival(SEARCH_RPS, 'search'),
    suggest: arrival(SUGGEST_RPS, 'suggest'),
  },
  thresholds: {
    'http_req_duration{name:search}': [`p(95)<${BUDGET.readP95Ms}`],
    'http_req_duration{name:suggest}': [`p(95)<${BUDGET.readP95Ms}`],
    http_req_failed: [`rate<${BUDGET.maxFailedRate}`],
    checks: ['rate>0.99'],
  },
};

http.setResponseCallback(okOrLimited);

const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function search() {
  const response = http.get(
    `${BASE_URL}/v1/search?q=${encodeURIComponent(pick(TERMS))}&type=${pick(TYPES)}&limit=20`,
    { tags: { name: 'search' } },
  );
  if (response.status === 429) {
    rateLimited.add(1);
    return;
  }
  check(response, { 'search 200': (r) => r.status === 200 });
}

export function suggest() {
  const term = pick(TERMS).slice(0, 4);
  const response = http.get(`${BASE_URL}/v1/search/suggest?q=${encodeURIComponent(term)}`, {
    tags: { name: 'suggest' },
  });
  if (response.status === 429) {
    rateLimited.add(1);
    return;
  }
  check(response, { 'suggest 200': (r) => r.status === 200 });
}
