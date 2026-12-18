#!/usr/bin/env bash
# The emulator-runner action runs each line of its `script:` in its own shell, so the multi-step
# part lives here. Optional env E2E_TAGS: comma-separated Maestro tags to include.
set -euo pipefail
args=()
if [[ -n "${E2E_TAGS:-}" ]]; then
  args+=(--include-tags "$E2E_TAGS")
fi
exec "$(dirname "${BASH_SOURCE[0]}")/run-flows.sh" "$1" "${args[@]}"
