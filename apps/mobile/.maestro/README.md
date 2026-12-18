# Maestro end-to-end tests (Android)

[Maestro](https://maestro.mobile.dev) flows that drive the real app against a real (local) API. They
are not part of the pull-request checks. They run on demand and nightly in GitHub Actions
(`.github/workflows/mobile-e2e.yml`), so nothing heavy runs on a developer machine.

## What is covered

| Flow                            | Journey                                                              |
| ------------------------------- | -------------------------------------------------------------------- |
| `01-sign-up`                    | Create an account: name, mobile number, OTP, password, date of birth |
| `02-login`                      | Sign in with number and password; still signed in after a cold start |
| `03-onboarding`                 | Sign up, then pick state, city and an industry on first-run setup    |
| `04-feed-open-post`             | Browse the home feed and open a post                                 |
| `05-discover-open-business`     | Search from Discover and open a business                             |
| `06-follow-business`            | Follow a business and unfollow it again                              |
| `07-send-enquiry`               | Send an enquiry to a business and land in the conversation           |
| `08-settings-sign-out`          | Open Settings from the menu and sign out                             |

Each flow starts from a wiped app (`subflows/launch-clean.yaml`), so flows never depend on each
other. Shared steps live in `subflows/` (`login`, `sign-up`, `enter-otp`, `open-business`).
Elements are found by `testID` (`id:` in Maestro), not by visible text, so copy changes do not
break the flows. The `testID`s are plain props on the existing components and change no UI.

## Where the OTP comes from

Nothing reads an SMS and the API has no test shortcut. The API runs with `SMS_PROVIDER=console`,
which prints `[dev sms] OTP for +91******1234: 123456` to its output. That provider is
refused on staging and production by the API's env validation, and this setup does not change it.

`scripts/otp-server.mjs` is a tiny helper (Node only, no dependencies, listens on `127.0.0.1:8099`)
that reads the API's output file and answers `GET /otp?last4=1234` with the newest code for that
number. `subflows/enter-otp.yaml` calls it with a Maestro script (`scripts/fetch-otp.js`). The
sign-up flows use a random unregistered number each run, so the code is always the one just sent.

## Run in CI (recommended)

GitHub, Actions, "Mobile end-to-end (Maestro)", "Run workflow". The optional `tags` input limits
the run (for example `smoke`). The job builds a debug APK, starts the backend with seed data,
boots an Android 14 emulator and runs the flows. The `maestro-report` artifact holds the JUnit
report, Maestro's screenshots and the API and Metro logs. It also runs nightly at 04:00 IST.

## Run locally

You need Docker, Node (see `.nvmrc`), pnpm, JDK 17, the Android SDK and an emulator or device
(an x86_64 emulator on a PC with hardware acceleration is fast; an Apple-silicon Mac uses arm64).
This is the heavy path; prefer CI unless you are writing a flow.

```bash
pnpm install
# 1. Backend: Postgres, Valkey, MinIO, Meilisearch, seed data, API on :3001, OTP helper on :8099
apps/mobile/.maestro/scripts/e2e-stack.sh up

# 2. A debug build of the app (loads its JavaScript from Metro) and Metro itself
cd apps/mobile
pnpm exec expo prebuild --platform android --no-install
(cd android && ./gradlew assembleDebug)        # add -PreactNativeArchitectures=x86_64 for an x86 emulator
pnpm exec expo start --port 8081 &

# 3. Install it and run the flows (an emulator or device must be connected: `adb devices`)
.maestro/scripts/run-flows.sh android/app/build/outputs/apk/debug/app-debug.apk
#    one flow:  .maestro/scripts/run-flows.sh <apk> --include-tags smoke
#    or by hand: maestro test .maestro/flows/02-login.yaml

# 4. Stop the backend
apps/mobile/.maestro/scripts/e2e-stack.sh down
```

On Windows run the scripts from Git Bash or WSL. Install the Maestro CLI from
<https://docs.maestro.dev/getting-started/installing-maestro>; CI uses version 2.14.0.

The debug build reaches the API at `http://10.0.2.2:3001` (the emulator's name for the host), which
is the app's built-in development default, and Metro through `adb reverse`. A release or preview
build cannot be used here: it requires an HTTPS API URL and blocks plain HTTP by design, and
the production profiles must stay that way.

## Test data

`pnpm db:seed` and `pnpm db:seed:demo` (run by `e2e-stack.sh`) create the reference data, two demo
users (`9000000001`, `9000000002`) and demo businesses with products and posts. The shared password
`supporters-demo-password` is a local throwaway printed by the seed script, not a secret. Override
the account with `maestro test -e E2E_LOGIN=... -e E2E_PASSWORD=...`. Sign-up flows create new
users in the throwaway database, which is discarded with the containers.

## Writing a flow

- Add a `testID` to the element if it has none, and use `id:` in the flow.
- Start with `runFlow: ../subflows/login.yaml` for a signed-in flow, or `launch-clean.yaml`.
- Use `extendedWaitUntil` with a timeout for anything that waits on the network.
- The app id is `com.supporters.app`. A preview build (`com.supporters.app.preview`) needs the id
  changed in each flow header.

## Maestro Cloud instead of the emulator job

Maestro Cloud (`maestro cloud`) runs the same flows on hosted devices and is faster to start. It
does not fit these flows today: the cloud devices cannot reach `127.0.0.1` on a CI runner, and the
sign-up OTP comes from the local API log. It would need a public test API with a test SMS
provider, which this repository does not have. See the pull request that added this folder for the
comparison.
