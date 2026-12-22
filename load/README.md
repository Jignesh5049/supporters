# Load tests (k6)

Before each release the backend spec asks for a k6 load test of feed, search and chat. These scripts run against **staging only**, never production, and never in a pull request (CI only checks that they parse).

| Script      | What it does                                                                                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `feed.js`   | Signed-in home feed (`GET /v1/feed`, two pages) at a ramping arrival rate, default 25 requests a second.                                                      |
| `search.js` | `GET /v1/search` and `GET /v1/search/suggest` with random terms, at a constant rate (see "Rate limits").                                                      |
| `chat.js`   | Per VU: open the conversation, list, send 3 messages over REST, read the thread; then a Socket.IO connection that sends 10 messages and times every ack.      |

## Budgets

They come from `docs/specs/product-spec.md` (Capacity and Speed) and live in `lib/budgets.js`:

| Check                                   | Threshold                                           | Source                                                    |
| --------------------------------------- | --------------------------------------------------- | --------------------------------------------------------- |
| Feed, search, suggest, chat reads       | p95 under **300 ms**                                | Product spec: "API p95 under 300 ms for feed, search and listing reads" |
| Chat delivery (socket send to ack)      | p95 under **1,000 ms**, 99% of sends acknowledged   | Product spec: "chat delivery under 1 s"                   |
| Chat send over REST                     | p95 under 500 ms                                    | Ours: the spec gives no figure for writes                 |
| Failed requests                         | under 1% (5xx, timeouts, unexpected 4xx)            | Ours                                                      |
| Peak load                               | 50 requests a second, 500 concurrent users, 1,000 chat connections | Product spec ("to confirm"); the defaults reach half of it, raise `FEED_RPS` and `CHAT_VUS` for the full figure |

A run exits non-zero when a threshold is crossed, which fails the workflow.

## What you need

- The staging origin, for example `https://staging.example.com`.
- **Test accounts**: ordinary buyer accounts that already exist on staging, as a JSON array `[{"identifier": "+919999900001", "password": "..."}]`. Nothing here creates accounts or sends OTPs. The staging seed (`apps/api/prisma/seed.ts`) creates two demo users, which is enough for about 16 feed requests a second (set `FEED_RPS` to match) and 20 chat VUs; for the full targets create more demo accounts. Never use real people's accounts.
  - Feed: at least `ceil(FEED_RPS / 8)` accounts (a signed-in user may make 600 requests a minute).
  - Chat: at least `CHAT_VUS / 10` accounts (an account may hold 10 sockets).
  - Sign-in is limited to 5 a minute per IP and 10 an hour per account, so `setup()` signs in one account every 13 seconds and a re-run within the hour can lock an account out. Access tokens last 15 minutes, so each script has to finish inside that: keep `DURATION` at 5m or less when there are many accounts, or run the scripts one at a time.
- For chat, `BUSINESS_ID`: the id of a business on staging that the test accounts may message (not owned by one of them). The test sends real messages into that business's inbox; use a seed business.

## Running locally against staging

[Install k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) (v2 or later, for `k6/websockets`). Then, from the repository root:

```powershell
$env:BASE_URL = 'https://staging.example.com'
$env:USERS = '[{"identifier":"+919999900001","password":"..."},{"identifier":"+919999900002","password":"..."}]'
$env:BUSINESS_ID = '<business uuid>'
k6 run load/feed.js
k6 run load/search.js
k6 run load/chat.js
```

Knobs (all optional environment variables): `DURATION` (time at full load, default `5m`), `FEED_RPS` (default 25), `SEARCH_RPS` and `SUGGEST_RPS` (default 0.9), `CHAT_VUS` (default 100), `SOCKET_MESSAGES` (default 10), `TERMS` (comma-separated search terms; the defaults assume seeded data, so set your own if staging holds different data).

## Running from GitHub

Actions, **Load test (k6, staging)**, Run workflow. Configure once under Settings, Secrets and variables, Actions:

| Name                     | Kind     | Value                                                  |
| ------------------------ | -------- | ------------------------------------------------------ |
| `STAGING_URL`            | variable | `https://<staging domain>`, no trailing slash          |
| `LOAD_TEST_USERS`        | secret   | The JSON array of test accounts                        |
| `LOAD_TEST_BUSINESS_ID`  | variable | Business uuid for the chat test                        |

The URL is a variable, not a workflow input, so a run can never be pointed at another host. The k6 summary of each script is attached to the run as the `k6-summaries` artifact.

## Rate limits

The API rate-limits every client, and a load test from one machine runs into those limits before it reaches the server's:

- `GET /v1/search` and `/v1/search/suggest`: 60 a minute **per IP** each. One machine can therefore send about 1 request a second of each, which is what `search.js` does by default. That checks latency under light load but not search capacity. To load Meilisearch itself, run the script from several machines (each with its own IP) or temporarily raise the limits on staging; do not remove them in code for a test.
- Guests: 300 requests a minute per IP. Signed-in users: 600 a minute per user. That is why `feed.js` and `chat.js` sign in.
- A `429` is counted in the `rate_limited` metric and is not a failed request; `feed.js` fails if more than 50 occur, which means too few test accounts.

## Reading a result

- `http_req_duration{name:feed}` (and `search`, `suggest`, `chat_*`) against the 300 ms budget.
- `chat_ack_ms`: time from sending `message:send` to the server's acknowledgement. The business side is not connected during the test, so this is the server-side half of delivery (accepted, stored and fanned out), not receipt on a second device.
- `chat_socket_errors`: handshakes refused (`too_many_connections`, `unauthorized`) or socket errors.
- Compare with the CloudWatch alarms on staging (`Supporters/App` metrics, p95 latency and queue backlog) during the run.
