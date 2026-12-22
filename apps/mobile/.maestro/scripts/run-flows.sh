#!/usr/bin/env bash
# Installs the debug APK on the connected emulator or device, forwards Metro's port, and runs the
# Maestro flows. Used by the CI workflow and by hand (see ../README.md).
#
#   apps/mobile/.maestro/scripts/run-flows.sh path/to/app-debug.apk [extra maestro test args]
#
# Env: REPORT_DIR (default apps/mobile/.maestro/.state/report) receives the JUnit report and
# Maestro's screenshots and logs.
set -euo pipefail

apk="${1:?usage: run-flows.sh <apk> [maestro test args]}"
shift || true
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
report="${REPORT_DIR:-$root/apps/mobile/.maestro/.state/report}"
mkdir -p "$report"

adb wait-for-device
adb install -r "$apk"
# A debug build loads its JavaScript from Metro on the host (port 8081).
adb reverse tcp:8081 tcp:8081

maestro test \
  --format junit \
  --output "$report/junit.xml" \
  --debug-output "$report/debug" \
  --test-output-dir "$report/output" \
  "$@" \
  "$root/apps/mobile/.maestro"
