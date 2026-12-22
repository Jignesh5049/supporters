# DevOps plan (draft for discussion)

Status: proposal, partly superseded. **Launch decision:** one environment, `production`, on `supporters.in`, about $50/month; `dev` deploys nowhere and tags on `main` deploy. Sections 1, 8 and 9 below describe the two-environment plan to return to as the site grows; the order of work is in [`staging-go-live.md`](staging-go-live.md). What was decided and changed during go-live, and what is still open, is in [`launch-log.md`](launch-log.md).

## Where the code stands

- `terraform fmt -check`, `init -backend=false` + `validate` (bootstrap, staging, production, Terraform 1.17.2), `tflint --recursive` and `trivy config` (HIGH/CRITICAL, with the reviewed `.trivyignore.yaml`) all pass on `dev`. Nothing needed fixing.
- Static checks only. The modules have **never been planned against AWS**, so expect a round of small provider/API errors on the first `plan`. Budget half a day for that, not zero.
- Provider lock files (`.terraform.lock.hcl`) are not committed yet; the README says to commit them with the first apply. A PR adds them for Linux, macOS and Windows so CI and laptops resolve the same builds.

## 1. Environments and promotion

| Environment | Source                  | Deploys                                                                              | Purpose                                            |
| ----------- | ----------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------- |
| local       | any branch              | none                                                                                 | `docker compose`/pnpm dev                          |
| staging     | `dev`                   | automatic on every merge to `dev` (`deploy.yml`)                                     | integration, client demos, mobile `preview` builds |
| production  | `main`, tagged `vX.Y.Z` | tag push or manual run, **required reviewer** on the `production` GitHub Environment | live                                               |

Recommendation:

1. Feature PRs go to `dev` (as today). Staging deploys itself.
2. To release, open a PR `dev` -> `main`, **merge-commit** (not squash, so `main` keeps `dev`'s history and the two stop diverging; today `main` and `dev` have already diverged by merge commits).
3. Tag `vX.Y.Z` on `main`. The tag triggers the production deploy, which waits for approval. Same image digest that ran on staging is what should ship: the workflow currently builds on the tag, so **a follow-up is to promote the already-built staging image tag instead of rebuilding** (rollback already works that way via `image_tag`).
4. Protect `main` (PR only, CI green, no force-push) and `dev` (CI green).

Staging and production share one AWS account (cost). That is acceptable at this size; separate accounts become worth it when a second engineer team or a compliance audit appears. Decision needed from the user, below.

## 2. State and bootstrap

- Keep the current design: `bootstrap/` (local state, applied once by a human) creates the S3 state bucket (versioned, KMS, TLS-only), lock table and GitHub OIDC provider; `envs/staging` and `envs/production` are separate roots with separate state keys.
- Immediately after bootstrap, **migrate bootstrap's own state into the bucket** and delete the local file; a lost laptop must not mean lost state.
- Switch locking to `use_lockfile = true` (Terraform 1.11+, DynamoDB locking is deprecated) and drop the table. One line in `backend.hcl`; saves a resource.
- No automated `apply`. CI runs static checks only. Add a **read-only `terraform plan` job** later (separate OIDC role with `ReadOnlyAccess` plus state read) that posts the plan on infra PRs; do this after the first successful manual apply, not before.
- Apply order: bootstrap -> staging -> (client sign-off) -> production. Staging is the dress rehearsal for every step.

## 3. Secrets

- SSM Parameter Store SecureString under `/supporters/<env>/`, one customer-managed KMS key per environment, Terraform creates placeholders and never overwrites (already built). Cheaper than Secrets Manager; keep Secrets Manager only for the RDS master password.
- Values are set by a human with `aws ssm put-parameter`, never in tfvars, git or chat. The deploy role reads them on the server at deploy time; nothing is baked into images.
- Rotation: JWT key (supports rotating `kid`), `X-Origin-Verify` quarterly (documented), RDS master (managed by RDS). Put the rotation dates in a recurring calendar item; there is no automation and none is needed yet.
- GitHub holds only role ARNs and instance IDs (no AWS keys). Keep it that way.

## 4. DNS, domain and certificates

- Route 53 hosted zone created **by hand** and delegated at the registrar (Terraform looks it up), because ACM validation needs working delegation. Registrar access is the long pole: ask the client for it first.
- Hostnames: `staging.<domain>`, `media-staging.<domain>`, `origin-staging.<domain>`; production `<domain>`, `media.`, `origin.`.
- Public certificate: one ACM cert in us-east-1 (CloudFront), DNS-validated by Terraform. Origin certificate: Caddy DNS-01 against Route 53 (port 80 is closed), needs the custom Caddy image from the `caddy` ECR repo.
- If the client's domain is not `supporters.in`, the only code to change is the two `EXPO_PUBLIC_API_URL` values in `eas.json` plus `EXPO_PUBLIC_WEB_ORIGIN` (PR #159) and the web server's `assetlinks.json` / `apple-app-site-association`.

## 5. CI/CD and deploy flow

Already built: PR CI (`ci.yml`, `security.yml`, `infra.yml`, `dast.yml`), image build and scan on PRs, `deploy.yml` (OIDC role, SSM Run Command to the single server, migrate, health check, **automatic rollback**), `deploy-smoke.yml`, mobile preview/release workflows, load tests. `DEPLOY_ENABLED` keeps it inert until configured.

Gaps to close, in order:

1. Run the first staging deploy by hand (`workflow_dispatch`) and watch it, before relying on merge-triggered deploys.
2. Promote-not-rebuild for production (section 1).
3. Add a `plan` job for infra PRs (section 2).
4. Migrations are forward-only. Rule: every migration must be backward-compatible with the previous release (expand, then contract) so rollback of the app image is always safe. Make it a PR checklist item.

Downtime: one server means a deploy briefly restarts containers. Acceptable at launch; the growth tier (second server + ALB) removes it.

## 6. Observability and alerting

Built: CloudWatch agent (logs, memory, disk), log groups with 30-day retention, alarms (server CPU/disk/memory/status, DB CPU/connections/storage/credits, CloudFront 5xx, API p95, API 5xx, queue backlog) to SNS email, CloudTrail, GuardDuty, Budgets, Sentry hooks in API/web/mobile.

Add, cheapest first:

1. **External uptime check** on `/health` and the home page (UptimeRobot/Better Stack free tier, or a Route 53 health check at about $1). The server alarming about itself does not help when the server is down.
2. Confirm both SNS email subscriptions, and add a phone/Slack/WhatsApp route for the one or two alarms that must wake someone (server status check, DB storage, 5xx rate). Email alone gets missed.
3. A single CloudWatch dashboard (golden signals) once real traffic exists. Do not build it on empty staging.
4. Sentry DSNs in SSM for api, web and mobile before the first client demo.

## 7. Backups and disaster recovery

- RDS: 7-day automated backups + PITR (staging 1 day), deletion protection. S3 media: versioning, 30-day noncurrent retention. EC2: daily EBS snapshots (7 kept). Valkey and Meilisearch are derived/rebuildable (`ops.sh reindex`); queued jobs in Valkey are lost on a hard failure and must be idempotent (verify this in the first load test).
- Targets to agree (proposal): **RPO 15 minutes** (PITR), **RTO 4 hours** (restore RDS to a new instance, relaunch the server from Terraform + last image tag, repoint SSM `DATABASE_URL`).
- Do the **restore drill on staging before production launch** and write the timings in `deploy/README.md`. A backup that has not been restored is not a backup.
- Single AZ and single server are a conscious launch-tier risk. Upgrade path in order of value: Multi-AZ RDS (about +$16), then second server behind an ALB.
- Copy the state bucket and the RDS final snapshot to a second region only if the client requires it; not recommended at this budget.

## 8. Rough monthly cost, Mumbai (USD, on-demand, not a quote)

From `infra/README.md`; confirm in the AWS Pricing Calculator before sign-off.

|                                                  | Staging (night stop)           | Production launch tier |
| ------------------------------------------------ | ------------------------------ | ---------------------- |
| EC2 (t4g.small / t4g.large), volume, public IPv4 | about 12                       | about 55-60            |
| RDS db.t4g.micro, 20 GB                          | about 10                       | about 16               |
| WAF (5 rules + ACL)                              | about 10                       | about 10               |
| S3, CloudFront, Route 53                         | about 2                        | about 6                |
| KMS keys, CloudWatch, flow logs, ECR             | about 5                        | about 10               |
| GuardDuty, Inspector, CloudTrail, Budgets        | (account-level, in production) | about 8-10             |
| **Total**                                        | **about 35-40**                | **about 100-110**      |

Total for both environments about **$140-150/month** at launch, versus the spec's $70 for production alone (the spec leaves WAF and security services out and under-prices on-demand EC2). Levers: Compute Savings Plan after 2-3 months (about -30% on EC2), AWS Activate credits, drop WAF on staging (-$10), Multi-AZ RDS adds about $16 when the client wants it.

## 9. What to do first (recommended order)

1. **Unblock the client items** (calendar time, not effort): AWS account + Identity Center, domain/registrar access, ops mailbox, MSG91 + DLT registration (weeks, the real critical path for sign-up on production; staging uses ConnectOTP meanwhile), SES production access request, Razorpay test keys.
2. Merge PR #159 (reference-data seed and web-origin) and the lock-file PR.
3. Bootstrap + first `plan` for staging; fix whatever the real API rejects.
4. Apply staging, set secrets, first manual deploy, smoke test per `staging-go-live.md`.
5. Staging OTP approach is decided (below, decision 2: ConnectOTP). Without an SMS provider configured, nobody can sign up on staging.
6. External uptime check, alert routing, Sentry DSNs.
7. Restore drill on staging; then production apply.
8. Promote-not-rebuild and the infra `plan` job.

## Decisions for the user

1. **One AWS account or two?** Recommendation: one account (cost, simplicity) now, with the roots already split so moving production later is a state move.
2. **Staging OTP until MSG91/DLT is live: decided, ConnectOTP for now.** It texts +91 numbers from its own DLT-registered sender, so no DLT is needed on our side, and no test-phone allow-list or fixed-code bypass is built. MSG91 stays as the later provider (`SMS_PROVIDER=msg91`). Cost about 0.27 INR per SMS plus 18% GST on prepaid credits (a few hundred INR a month at staging volume). Phone numbers and OTP codes are processed by a third party, so the privacy policy and DPDP records must list ConnectOTP. See staging-go-live.md, "OTP on staging".
3. **Monthly budget to tell the client:** plan on about $110 production (about $145 with staging), not the spec's $70. Which figure goes in `monthly_budget_usd`?
4. **RPO/RTO:** are 15 minutes / 4 hours acceptable for launch, with Multi-AZ deferred?
5. **Release flow:** merge-commit `dev` -> `main` and tag from `main`, with production gated by you as reviewer. OK?
6. **Alert channel** beyond email (WhatsApp/Slack/phone) and who is on call.
7. **Domain:** is `supporters.in` the real domain, and who controls the registrar?
