# Launch log: AWS go-live and v0.1.0 (December 2026)

What was decided and changed while taking Supporters from code to a live AWS environment, in the
order it happened, plus what is still open. The how-to lives in
[`staging-go-live.md`](staging-go-live.md) (runbook), [`devops-plan.md`](devops-plan.md) (plan and
costs), [`../deploy/README.md`](../deploy/README.md) (deploy workflow) and
[`../infra/README.md`](../infra/README.md) (Terraform). This page is the record of why things look
the way they do.

No secret, key, password or phone number belongs on this page.

## Decisions

| Date       | Decision                                                                                                                                                                                                                                                                                           |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-20 | Budget target about **$50/month** to start. RPO 15 min / RTO 4 h accepted for launch (no Multi-AZ). Release flow: `dev` → `main` by merge commit, tag `vX.Y.Z` on `main`, a reviewer approves the production deploy. Alerts by email, plus an SMS at 90% of budget.                               |
| 2026-12-20 | OTP SMS through **ConnectOTP** for now (its own DLT-registered sender, so no DLT on our side). MSG91 stays as the later provider.                                                                                                                                                                  |
| 2026-12-21 | Android package id is final: **`in.supporters.app`** (PR #180). iOS is out of scope for launch.                                                                                                                                                                                                    |
| 2026-12-21 | AWS: one account, `648395693325`, region `ap-south-1` (Mumbai), CLI profile `sup-dev`.                                                                                                                                                                                                             |
| 2026-12-22 | **DNS stays on Cloudflare** (free plan, DNS only). Records that Terraform would have created in Route 53 are added by hand. Every record pointing at AWS is **DNS only (grey cloud)**, never proxied. (PR #183)                                                                                    |
| 2026-12-22 | **One environment for launch**: the production Terraform root with lean sizing serves the live app at **`supporters.in`** in production mode. t4g.small (now t3a.medium, blocker 5), db.t4g.micro, single AZ, WAF on, always on, real-data protections on. Staging root stays unused until the app grows. (PR #184)        |
| 2026-12-22 | **Deploys only from `main`**: CI builds the images, pushes them to ECR, and the server pulls them. A `v*` tag on a commit of `main` deploys after a reviewer approves the `production` GitHub environment. Merges to `dev` deploy nowhere. (PR #184)                                              |
| 2026-12-22 | Certificates: **AWS ACM** on CloudFront for `supporters.in` and `media.supporters.in` (free, auto-renews through its validation CNAMEs), **Let's Encrypt** on the server for `origin.supporters.in` (Caddy, HTTP-01 on port 80). Cloudflare's SSL mode only matters for proxied records.        |
| 2026-12-22 | First platform release is **`v0.1.0`** (PR #186). The earlier `v1.0.0` and `apk-v1.0.0` tags are APK demo builds.                                                                                                                                                                                |

## Cost

Rough on-demand monthly cost for the single environment: **about $60-70** (the server alone
is about $18 on t3a.medium against about $8 on the planned t4g.small; check the first bill). Budget
alerts stay at $50. The server is already the size planned for about 1-3k monthly users; split production and staging at about 10k. Details and the per-user-count
table are in [`devops-plan.md`](devops-plan.md). New-account AWS Free Tier credits (up to $200,
valid 12 months from account creation) sit with the organization's management account; at this
rate they cover about 3 months. AWS Activate Founders (up to $1,000) is worth applying for.

## Blockers hit and how they were fixed

### 1. Organization policy denied almost everything in Mumbai

- **Symptom:** explicit denies for S3, KMS, DynamoDB, EC2, RDS, SSM, SNS, SES, ECR, CloudWatch and
  more, in every region tried, although `sup-dev` has `AdministratorAccess`.
- **Cause:** the account was created through AWS's simplified sign-up ("new AWS experience",
  Builder ID projects). Its organization (`o-7ezzff3o4u`, management account `251528148322`, owned
  by the client) carries `AdvancedModeRegionRestrictionSecurityControlPolicy` (`p-5joj5n8q`). Its
  `RegionFloor` statement only allowed the sign-up region (`ap-southeast-2`) plus `us-east-1` and
  `us-west-2`, and `UsEast1Partitional` only allowed global services in `us-east-1`. Advanced
  features were already active, so the policy was customer managed and editable.
- **Why the console would not save it:** the console validator rejects `builderid:*` (an AWS-internal
  prefix in AWS's own template), and the policy was over the 5,120-character SCP limit.
- **Fix (2026-12-22, applied by the client from CloudShell in the management account):**
  - `ap-south-1` added to `RegionFloor`.
  - `sns:*` and `cloudwatch:*` added to the `UsEast1Partitional` `NotAction` list (CloudFront and
    WAF alarms and their SNS topics live in `us-east-1`).
  - The 30 individual `lightsail:` actions folded into `lightsail:*`, the 9 `user-subscriptions:`
    actions into `user-subscriptions:*`, and the partial `cloudwatch:` entries dropped (covered by
    `cloudwatch:*`), to fit the size limit. `builderid:*` kept.
  - Saved with `aws organizations update-policy` (the API accepts what the console validator
    rejects). The previous policy is in CloudShell as `backup.json`; restoring it is the same
    command with that file.
- **Effect:** every account in that organization may now use Mumbai. `us-west-2` and
  `ap-southeast-2` unchanged. `us-east-1` still only allows the services in its list, which covers
  everything our Terraform creates there (ACM, WAF, CloudFront, KMS, Logs, SNS, CloudWatch).
- Reference: [AWS: managed policies for your organization](https://docs.aws.amazon.com/accounts/latest/reference/scps-and-rcps-for-projects.html),
  [AWS: activate advanced features](https://docs.aws.amazon.com/accounts/latest/reference/activate-advanced-features.html).

### 2. Terraform assumed Route 53

DNS stays on Cloudflare, so PR #183 added `dns_provider = "external"`: no Route 53 lookups or
records, Terraform prints the records to add instead (`terraform output dns_records_table`), and
the server's certificate moved from a Route 53 DNS challenge to HTTP-01. The trade-off: port 80 is
open to the internet; the server only answers there during issuance and renewal. The alternative
was a Cloudflare token on the server able to edit every record of the zone.

### 3. Audit checks failing on every PR

New high advisories in transitive dependencies (`plist` via Expo config plugins, `mysql2` via the
Prisma CLI, `parse5` via jsdom in tests). Fixed with scoped, documented overrides in
`pnpm-workspace.yaml` (PR #185).

### 4. API would not have started on the first deploy

The server treated never-set SSM parameters (`PLACEHOLDER-set-out-of-band`) as real values. Fixed
in PR #187.

### 5. No t4g capacity in any Mumbai zone

- **Symptom:** the first full apply hung on `aws_instance` for 20+ minutes ("Still creating...").
- **Cause:** CloudTrail showed every `RunInstances` failing with `InsufficientInstanceCapacity` for
  t4g.small in `ap-south-1a`; Terraform retries that silently.
- **Tried:** t4g.small in 1a and 1b, then t4g.medium in 1b, 1a and 1c. All refused.
- **Fix:** the app server is a **t3a.medium** (x86, 2 vCPU, 4 GB) in `ap-south-1a`, created at the first
  attempt. The AMI and the Compose download follow the instance type, and the Deploy workflow builds
  `linux/amd64` images to match. `app_zone_index` picks the zone and 1c has a public subnet as a
  fallback (PR #191). Going back to Graviton means changing `instance_type` and the runner and
  `PLATFORM` in `deploy.yml` together.
- **Tip:** set `AWS_MAX_ATTEMPTS=6` before `terraform apply` so a capacity error fails fast instead of
  retrying silently. The attempts cost nothing and cannot create more than one server.

### 6. CloudFront refused: account not verified

- **Symptom:** `AccessDenied: Your account must be verified before you can add new CloudFront
  resources.`
- **Cause:** AWS blocks CloudFront on new accounts until Support verifies them.
- **Fix:** open a free AWS Support case (Account and billing → Account → Other account issues)
  quoting the error and request ID. Everything else applies meanwhile; after verification, the same
  `terraform plan` / `apply` creates only the two distributions.

### 7. Terraform wanted to replace the new server

Right after the server was created, the next plan destroyed and recreated it: attaching the Elastic
IP makes AWS report `associate_public_ip_address = true`, and the code says false. The server now
ignores that attribute, and the plan is back to 0 to change and 0 to destroy. Always read the
"to destroy" count before applying.

### 8. The first deploy could not log in to AWS

`Not authorized to perform sts:AssumeRoleWithWebIdentity`. GitHub puts permanent ids in the token's
subject (`repo:Jignesh5049@225653961/supporters@1408793235:environment:production`), and the role
trusted the plain name. CloudTrail (`AssumeRoleWithWebIdentity`) shows the exact subject it received.
`github_repository` in `terraform.tfvars` now holds the form with ids.

### 9. CodeQL alerts on the release PR

The first PR into `main` surfaced two existing high alerts from `dev`:

- `js/bad-tag-filter` in `apps/web/e2e/csp.spec.ts`: fixed (case-insensitive regex, PR #188).
- `js/insufficient-password-hash` in `apps/api/src/modules/auth/passwords.ts`: **false positive**.
  Passwords are stored with argon2id; the flagged SHA-1 is the Have I Been Pwned range check, which
  requires SHA-1 and only sends 5 hex characters (k-anonymity). The release was merged with this
  check red by decision; dismissing the alert as a false positive in GitHub is the repo owner's call.

## Temporary direct mode (no CloudFront)

**Status: temporary, decided 2026-12-22. Turn it off before launch.** AWS has not verified the account
for CloudFront, so for testing the site runs without it. One Terraform setting controls all of it:
`cloudfront_enabled = false` in `envs/production/terraform.tfvars`.

| What                | Direct mode (now)                                        | Normal (launch)                              |
| ------------------- | -------------------------------------------------------- | -------------------------------------------- |
| `supporters.in`     | A record to the server, `13.235.184.116`                 | CNAME to CloudFront                          |
| HTTPS port          | open to `direct_https_ipv4_cidrs` (everyone by default)  | CloudFront addresses only                    |
| Origin secret       | not required (`ORIGIN_MODE=direct`)                      | every request without it is dropped          |
| Certificate         | Let's Encrypt for `supporters.in`, on the server         | ACM on CloudFront, Let's Encrypt on origin   |
| Images and videos   | read straight from S3; `public/` is world-readable       | `media.supporters.in`, private bucket        |
| Bucket encryption   | S3-managed keys (S3 never serves KMS files anonymously)  | our KMS key                                  |
| WAF, `/admin` IP list | **not in the path**                                    | on                                           |

Only `public/` is readable. `chat/`, `kyc/` and `invoices/` stay private. KYC works as usual (the
admin opens documents through 5-minute links), but use fake documents and no real personal data in
this mode. Open `https://supporters.in` with the `https://`:
plain `http://` does not redirect.

### Undo it (after AWS verifies the account)

1. Set `cloudfront_enabled = true` in `terraform.tfvars`. Make sure the `origin` A record exists.
2. `terraform plan`: expect the two distributions, the 5xx alarm and the bucket policy to be created or
   changed, and only the `app_https_direct` rule to be destroyed. Apply. The site is down from here
   until step 4.
3. In Cloudflare, replace the `supporters.in` A record with the CNAME from
   `terraform output -raw dns_records_table`, and add `media`. Both DNS only (grey cloud).
4. Redeploy the current tag (Deploy workflow, `image_tag`), so the server picks up the new settings.
5. Check: `https://supporters.in/health` answers, `https://13.235.184.116` does not connect, an uploaded
   image loads from `media.supporters.in`, and its direct S3 link is refused.
6. Delete the test accounts and their content, and any test files, before real users arrive.
7. Once this is not coming back, remove `cloudfront_enabled`, `direct_https_ipv4_cidrs`,
   `public_media_read` and `deploy/caddy/origin/direct.caddy` from the code.

## What exists in AWS now

- **Bootstrap** (local state; back up `infra/terraform/bootstrap/terraform.tfstate` off this PC):
  state bucket `supporters-tfstate-648395693325`, lock table `supporters-tfstate-lock`, KMS alias
  `alias/supporters-tfstate`, GitHub OIDC provider.
- **ACM certificate** in `us-east-1` for `supporters.in` and `media.supporters.in`: issued.
- **Production root** (state in the bucket above): network, database, buckets, KMS keys, SSM
  parameters (placeholders), ECR repositories, SES identity, WAF, alarms and SNS topics, GuardDuty,
  Inspector, CloudTrail, budget, app server `i-0605ce1e3c43c874b`
  (t3a.medium, `ap-south-1a`, first-boot setup verified) with Elastic IP `13.235.184.116`. The two CloudFront
  distributions wait for the account verification.

## DNS records in Cloudflare (all DNS only, grey cloud)

| Type  | Name                                                  | Value                                                                    | Status / note                                 |
| ----- | ----------------------------------------------------- | ------------------------------------------------------------------------ | --------------------------------------------- |
| CNAME | `_e447de75380355eda569673152fca2df`                   | `_859c4625c6caa4d021cf32433a3d9209.wzccmgtwzk.acm-validations.aws`       | added; ACM validation, keep forever           |
| CNAME | `_185a2f6ed24074d77a3ff4594abedad8.media`             | `_b9fdf3eb3dfaa784b63a6b1bdb713f9f.wzccmgtwzk.acm-validations.aws`       | added; ACM validation, keep forever           |
| A     | `origin`                                              | `13.235.184.116`                                                         | to add                                        |
| CNAME | `e2herakvttnbgvgqz4i5geg7ub6t5qih._domainkey`         | `e2herakvttnbgvgqz4i5geg7ub6t5qih.dkim.amazonses.com`                    | to add; SES DKIM                              |
| CNAME | `45tg3ekhhszsyutuvcoasouxr2ezrfnb._domainkey`         | `45tg3ekhhszsyutuvcoasouxr2ezrfnb.dkim.amazonses.com`                    | to add; SES DKIM                              |
| CNAME | `66yw4vkcq7w7d3s6l7pf7so737cginje._domainkey`         | `66yw4vkcq7w7d3s6l7pf7so737cginje.dkim.amazonses.com`                    | to add; SES DKIM                              |
| MX    | `mail`                                                | `feedback-smtp.ap-south-1.amazonses.com`, priority 10                    | to add; SES MAIL FROM                         |
| TXT   | `mail`                                                | `v=spf1 include:amazonses.com ~all`                                      | to add; SPF                                   |
| TXT   | `_dmarc`                                              | `v=DMARC1; p=none`                                                       | to add, only if none exists                   |
| A     | `supporters.in` (apex, `@`)                           | `13.235.184.116`                                                         | to add now; **temporary**, direct mode        |
| CNAME | `supporters.in` (apex, flattened)                     | the app CloudFront domain (`terraform output dns_records_table`)         | after CloudFront exists                       |
| CNAME | `media`                                               | the media CloudFront domain                                              | after CloudFront exists                       |

The old proxied apex and `www` records were removed. Set Cloudflare SSL/TLS mode to Full (strict)
as a default for anything proxied later.

## Still open

| Owner         | Item                                                                                                                                                                       |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Before launch** | **Turn off direct mode** (section "Temporary direct mode", "Undo it"): CloudFront and WAF back on, bucket private again, test data deleted.                             |
| User          | AWS Support case for CloudFront verification, then re-run plan/apply, then add the apex and `media` records.                                                              |
| User          | Add the remaining Cloudflare records above. Confirm the AWS SNS subscription emails.                                                                                     |
| User          | Real values for the SSM SecureStrings (JWT keys, OTP HMAC key, TOTP and payout encryption keys, Valkey and Meilisearch keys); ConnectOTP live key (`sk_live_`, production mode refuses test keys). Runbook step 5. |
| User          | Optional: allow your IP for `/admin` (`admin_allowed_ipv4_cidrs`).                                                                                                        |
| Jignesh       | GitHub `production` environment (required reviewers, deploy from `main` and `v*` tags only) with `AWS_DEPLOY_ROLE_ARN`, `EC2_INSTANCE_ID=i-0605ce1e3c43c874b`, `PUBLIC_URL=https://supporters.in`; repo variables `AWS_REGION=ap-south-1`, then `DEPLOY_ENABLED=true` last. |
| Jignesh       | Default branch `dev`; `EXPO_TOKEN` in the `preview` environment; Play Console app record for `in.supporters.app` with Play App Signing; store listing and App content forms; EAS upload keystore and OTA signing key pair. |
| Client/Jignesh | SES production access after DKIM verifies (issue #181).                                                                                                                  |
| Code          | App database login is fixed (the RDS master password already rotates every 7 days and the app does not use it). To rotate the app login too, the API must read the password for each new connection.  |
| Code          | Server setup does not pass the Razorpay, payout and invoice settings to the app yet, so payments stay off until that is added.                                            |
| Code          | Mobile push notifications need a Firebase project (`google-services.json`) and its FCM key uploaded to EAS. App links need `/.well-known/assetlinks.json` with the Play signing fingerprint (404 today). |
| Code          | Terraform backend warns that `dynamodb_table` is deprecated in favour of `use_lockfile`; harmless, switch later.                                                          |
| Code          | Debug-build `expo-notifications` "custom sound 'default' not found" error was hidden for e2e, not fixed.                                                                 |

## First deploy, once the above is done

1. Merge `dev` into `main` through a release PR; tag `vX.Y.Z` on `main` (for example `v0.1.1`).
2. The Deploy workflow builds and scans the images, waits for the `production` reviewer, pushes to
   ECR, rolls them onto the server through SSM, and checks `https://supporters.in/health`, rolling
   back by itself if it fails.
