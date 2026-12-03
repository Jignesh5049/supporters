# Store privacy drafts: Apple privacy labels and Google Data Safety

**Draft for the client to review.** It lists what the mobile app code and its dependencies do today. The legal owner of the store answers is the client; check them against the privacy policy and the API's real data flows (`docs/specs/backend-spec.md`) before submitting. Any new SDK or data field needs this page and `app.json` (`ios.privacyManifests`) updated in the same PR.

## Data the app handles

| Data | Why | Where it goes | Shared with third parties | Optional? |
| --- | --- | --- | --- | --- |
| Name, email address, phone number | Account, OTP sign-in, business and supporter profiles | Supporters API | No (SMS OTP provider acts as a processor) | Required |
| Photos (profile, catalog, posts, verification documents) | Product and post images, business verification | Supporters API and object storage | No | Optional, only when the user picks a photo |
| Messages and posts, enquiries, reviews | Core features | Supporters API | No | Required for those features |
| Bank and payout details, wallet and transaction history | Withdrawals and referral rewards | Supporters API, payment provider (Razorpay) | Payment provider | Only for withdrawing users |
| User id | Account identity | Supporters API | No | Required |
| Push token | Notifications | Supporters API, Expo push service, Apple and Google push services | Expo, Apple, Google | Optional (user can decline notifications) |
| Crash and performance data | Stability | Sentry. Tokens, phone numbers and payout fields are scrubbed before sending, and Sentry is off in development. | Sentry | Not user-controlled in v1 |
| Biometrics | Face ID or fingerprint to confirm a withdrawal | **Stays on the device** (OS prompt, never read by the app) | No | Optional |
| Location, contacts, advertising id, browsing history | Not collected | n/a | n/a | n/a |

No third-party advertising, analytics-for-ads or tracking SDKs are used. Data is encrypted in transit (HTTPS only) and tokens are stored in the Keychain or Keystore through SecureStore. Account deletion is available in the app and through a web URL (required by both stores; add the final URL to both listings).

## Apple

### Privacy manifest (`app.json` → `ios.privacyManifests`)

- `NSPrivacyTracking`: false, no tracking domains.
- Required-reason APIs: file timestamp (`C617.1`, `0A2A.1`, `3B52.1`), user defaults (`CA92.1`), system boot time (`35F9.1`), disk space (`E174.1`, `85F4.1`). These are the categories that React Native, Expo modules, MMKV and the Sentry SDK use; they are the same set Expo recommends for the SDK 58 template. Each reason means the API is used only for the app's own functionality, never for fingerprinting.
- Collected data types: name, email, phone, payment info, photos or videos, other user content, user id, device id (push token) and crash and performance data, all for app functionality only. Crash and performance data is marked not linked to the user. Nothing is used for tracking.
- Before each iOS release run `eas build --platform ios --profile preview` (or inspect the archive) and check Xcode's "Privacy Report" for any new required-reason API a dependency added.

### App Privacy ("nutrition label") answers

| Category | Collected | Linked to user | Used for tracking | Purpose |
| --- | --- | --- | --- | --- |
| Contact info: name, email, phone | Yes | Yes | No | App functionality |
| Financial info: payment info | Yes | Yes | No | App functionality |
| User content: photos, messages, other user content | Yes | Yes | No | App functionality |
| Identifiers: user id, device id | Yes | Yes | No | App functionality |
| Diagnostics: crash data, performance data | Yes | No | No | App functionality |
| Everything else (location, health, browsing, search history, contacts, purchases, sensitive info) | No | n/a | n/a | n/a |

Also required: the privacy policy URL, `ITSAppUsesNonExemptEncryption: false` (already set; the app uses only OS and HTTPS encryption), the Sign in with Apple rule does not apply (no third-party social login), and an in-app account deletion path.

## Google Play Data Safety

| Question | Answer |
| --- | --- |
| Does the app collect or share user data? | Collects: yes. Shares: payment details go to the payment provider as a processor, and the crash reports go to Sentry; confirm with the client whether these count as "sharing" under Google's service-provider exemption. |
| Is all data encrypted in transit? | Yes (HTTPS only, cleartext disabled). |
| Can users request data deletion? | Yes, in the app and at the account deletion web URL. |
| Personal info: name, email address, phone number, user ids | Collected. App functionality, account management. Required. |
| Financial info: payment info (payout bank details), purchase history | Collected. App functionality. Optional (only for withdrawals). |
| Photos and videos | Collected. App functionality. Optional. |
| Messages: in-app messages (other in-app content) | Collected. App functionality. |
| App activity: other user-generated content | Collected. App functionality. |
| App info and performance: crash logs, diagnostics | Collected. Analytics is not used; stability only. Not linked where scrubbed. |
| Device or other ids: push token | Collected. App functionality (notifications). |
| Location, contacts, calendar, audio, health, web browsing | Not collected. |
| Biometrics | Not collected. Fingerprint and face checks happen in the OS and the app only receives yes or no. |

Permissions declared on Android: `CAMERA`, `USE_BIOMETRIC`, `USE_FINGERPRINT`. Broad storage, media and overlay permissions are blocked in `app.json`. Photo selection uses the system picker.

## Keeping this accurate

1. Adding an SDK or a screen that collects data: update the table above and `app.json` in the same PR.
2. `src/release/config.test.js` checks the manifest declares no tracking and gives every API category a reason, but it cannot know what a new dependency uses, so the Privacy Report check before each iOS release is required.
