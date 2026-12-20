#!/usr/bin/env bash
# Starts or stops the throwaway backend the Maestro flows run against, on this machine only:
# the infrastructure containers from apps/api/docker-compose.yml, seeded data, the API on
# 127.0.0.1:3001 with the console SMS provider, and the OTP helper on 127.0.0.1:8099.
# Every credential is a local throwaway; nothing here reaches staging or production.
#
#   apps/mobile/.maestro/scripts/e2e-stack.sh up
#   apps/mobile/.maestro/scripts/e2e-stack.sh down
#
# Needs: Docker, Node 24, pnpm and `pnpm install` already done. State (pid files, logs) lives in
# apps/mobile/.maestro/.state (gitignored).
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
state="$root/apps/mobile/.maestro/.state"
api="$root/apps/api"
helper="$root/apps/mobile/.maestro/scripts/otp-server.mjs"

# Replace KEY=value in .env, or append it, so the override is explicit and the file stays valid.
set_env() {
  if grep -q "^$1=" .env; then
    sed -i.bak "s|^$1=.*|$1=$2|" .env && rm -f .env.bak
  else
    echo "$1=$2" >> .env
  fi
}

wait_for() {
  for _ in $(seq 1 60); do
    curl -fsS -o /dev/null "$1" && return 0
    sleep 2
  done
  echo "$1 did not come up; see $state" >&2
  return 1
}

case "${1:-}" in
  up)
    mkdir -p "$state"
    (cd "$api" && docker compose up -d --wait)
    cd "$api"
    [[ -f .env ]] || cp .env.example .env
    grep -q '^JWT_PRIVATE_KEY=' .env || pnpm --silent keys:generate >> .env
    grep -q '^MEILI_SEARCH_KEY=' .env || MEILI_MASTER_KEY=meili-local-master-key pnpm --silent search:init >> .env
    # The console SMS provider prints every OTP to the API log, which the helper reads. The API
    # refuses it when NODE_ENV is staging or production, so this cannot be switched on there.
    set_env NODE_ENV development
    set_env SMS_PROVIDER console
    # No outbound call to Have I Been Pwned from CI, and the test password is not a real secret.
    set_env BREACHED_PASSWORD_CHECK false
    pnpm db:generate
    pnpm db:deploy
    pnpm db:seed
    pnpm db:seed:demo
    pnpm storage:init
    pnpm search:reindex

    : > "$state/api.log"
    node --env-file=.env --import tsx src/server.ts > "$state/api.log" 2>&1 &
    echo $! > "$state/api.pid"
    wait_for http://127.0.0.1:3001/health

    OTP_LOG="$state/api.log" node "$helper" > "$state/otp-helper.log" 2>&1 &
    echo $! > "$state/otp-helper.pid"
    echo "stack is up: API http://127.0.0.1:3001, OTP helper http://127.0.0.1:8099"
    ;;
  down)
    for name in api otp-helper; do
      if [[ -f "$state/$name.pid" ]]; then
        kill "$(cat "$state/$name.pid")" 2>/dev/null || true
        rm -f "$state/$name.pid"
      fi
    done
    (cd "$api" && docker compose down)
    ;;
  *)
    echo "usage: $0 up|down" >&2
    exit 2
    ;;
esac
