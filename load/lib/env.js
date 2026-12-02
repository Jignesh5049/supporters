import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

/** The environment under test, for example https://staging.example.com (no trailing slash). */
export const BASE_URL = (__ENV.BASE_URL || '').replace(/\/+$/, '');
if (!/^https?:\/\//.test(BASE_URL)) {
  throw new Error(
    'Set BASE_URL to the staging origin, for example BASE_URL=https://staging.example.com',
  );
}

/**
 * Test accounts: USERS is a JSON array of {"identifier": "...", "password": "..."}. They must be
 * ordinary buyer accounts that already exist on staging; nothing here creates accounts.
 */
export function readUsers() {
  if (!__ENV.USERS)
    throw new Error('Set USERS to a JSON array of {identifier, password} test accounts');
  const users = JSON.parse(__ENV.USERS);
  if (!Array.isArray(users) || users.length === 0)
    throw new Error('USERS must be a non-empty array');
  return users;
}

/** 429 means the API's own rate limit did its job; it is counted, not treated as a failure. */
export const rateLimited = new Counter('rate_limited');

/** 429 is expected under load (see README, "Rate limits"); every other non-2xx is a failure. */
export const okOrLimited = http.expectedStatuses({ min: 200, max: 299 }, 429);

// POST /v1/auth/login is limited to 5 per minute per IP, so sign-in is paced one every 13 s.
const LOGIN_PACE_SEC = 13;

/**
 * Signs the test accounts in as a mobile client (tokens come back in the body) and returns their
 * access tokens. Call from setup(). Access tokens last 15 minutes, so a run must stay under that.
 */
export function signIn(users) {
  const tokens = [];
  users.forEach((user, index) => {
    if (index > 0) sleep(LOGIN_PACE_SEC);
    const response = http.post(
      `${BASE_URL}/v1/auth/login`,
      JSON.stringify({ identifier: user.identifier, password: user.password }),
      {
        headers: { 'content-type': 'application/json', 'x-client': 'mobile' },
        tags: { name: 'login' },
      },
    );
    const ok = check(response, { 'login succeeded': (r) => r.status === 200 });
    if (!ok) throw new Error(`Login failed for account #${index + 1}: HTTP ${response.status}`);
    tokens.push(response.json('accessToken'));
  });
  return tokens;
}

export const authHeaders = (token) => ({ headers: { authorization: `Bearer ${token}` } });
