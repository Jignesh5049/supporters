# Go-live runbook

How to take `<domain>` from nothing to a working site. **There is one deployed environment:
`production`, the live site** at `https://<domain>` (decided for launch, about $50/month). The
long explanations live in [`infra/README.md`](../infra/README.md) and
[`deploy/README.md`](../deploy/README.md); this page is the order to do things in and what to check
after each step. (The file keeps its old name so links still work; `envs/staging` stays unused until
the site is big enough to split, around 10k monthly active users.)

**Nobody runs `terraform apply` without reading the plan first.** No real secret goes into git, a
chat, a ticket or `terraform.tfvars`.

## 0. What must exist first

| Needed                                                             | Why                                                                        | Blocks           |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------- | ---------------- |
| AWS account, root MFA on                                           | Everything runs in it (Mumbai, `ap-south-1`)                               | step 3 onwards   |
| Access to the domain's DNS                                         | `<domain>`, `media.<domain>`, `origin.<domain>`                            | step 4           |
| An ops mailbox (`alert_emails`)                                    | SNS alarm and budget mails                                                 | step 4           |
| GitHub admin on the repository                                     | the `production` environment and its reviewers                             | step 7           |
| ConnectOTP account, credits and an `sk_live_` key with `otp:send`   | Real OTP SMS. **Production refuses test keys and boots with no console SMS** | first deploy     |
| SES production access                                              | Real email. Until granted, mail goes only to verified addresses            | email            |
| Razorpay and RazorpayX live keys, and the invoice seller details   | Premium and payouts (optional at first; see `apps/api/.env.example`)       | Premium, payouts |

## 1. Tools

Terraform 1.17, AWS CLI v2, `jq`, `openssl`. Keep provider downloads off a small system drive with
`TF_PLUGIN_CACHE_DIR`. Set `AWS_PROFILE`.

## 2. DNS

`dns_provider = "external"` (the choice for `supporters.in`, on Cloudflare) means Terraform writes no
records and you add them by hand. **Every record that points at AWS must be DNS only (grey cloud),
never proxied**: a proxied record breaks CloudFront, certificate validation and the origin
certificate. A CNAME at the apex is fine on Cloudflare (CNAME flattening).

- Before step 4, export the zone, then remove whatever currently sits on the apex: the proxied
  `A`/`AAAA`/`CNAME` records named `@` (and `www`), or the Workers/Pages custom domain that created
  them. Leave mail and verification (`MX`, `TXT`) records alone, and check that no `_dmarc`, `mail`,
  `media` or `origin` record already exists.
- If the zone has CAA records, they must allow `amazon.com` and `letsencrypt.org`.
- Nothing serves `www`. If you want it, add it later as a proxied record with a Cloudflare redirect
  rule to `https://<domain>` (this one record is not an AWS record).

With `dns_provider = "route53"` instead, create the hosted zone first
(`aws route53 create-hosted-zone --name <domain> --caller-reference "$(date +%s)"`), delegate the name
servers, and skip the "add records" steps.

## 3. Remote state (once per account)

```bash
cd infra/terraform/bootstrap
cp example.tfvars terraform.tfvars      # set state_bucket_name
terraform init && terraform plan -out=tfplan   # read it: 11 to add
terraform apply tfplan
```

Back up `terraform.tfstate` from this folder (bootstrap keeps local state). Note the outputs: bucket, lock table, region, KMS key.

## 4. Production infrastructure

```bash
cd infra/terraform/envs/production
cp example.backend.hcl backend.hcl      # fill from the bootstrap outputs
cp example.tfvars terraform.tfvars      # domain, dns_provider, alert_emails, github_repository, admin IPs
terraform init -backend-config=backend.hcl
```

The lean launch settings are in `example.tfvars`: `t4g.small`, `db.t4g.micro`, budget 50, account
resources owned here. The database has 7-day point-in-time backups, deletion protection and a final
snapshot; the server has daily snapshots and termination protection. It runs all night.

**First pass: the certificate only** (the full apply waits for it).

1. `terraform apply -target=module.edge.aws_acm_certificate.this` (1 resource; the targeting warning is expected).
2. `terraform output acm_validation_records` shows two CNAMEs. Add them in Cloudflare: CNAME, DNS only, TTL Auto. Keep them permanently; renewal uses them.

**Second pass: everything.**

3. `terraform plan -out=tfplan`, read it (about 160 resources), `terraform apply tfplan`. It waits for the certificate (usually minutes, up to 75); CloudFront takes 10 to 15 minutes.
4. `terraform output -raw dns_records_table` prints every record. Add the rest, all DNS only: `<domain>` and `media` CNAMEs, the `origin` A record, three DKIM CNAMEs, the `mail` MX (priority 10) and TXT, and `_dmarc`.
5. Check: `nslookup origin.<domain> 1.1.1.1` shows the server's Elastic IP (not a Cloudflare address), and `nslookup media.<domain> 1.1.1.1` shows a `cloudfront.net` name.

Then:

- Subscribe your phone to the 90% budget alert (not in Terraform, so the number stays out of code and state): `aws sns subscribe --region ap-south-1 --topic-arn <budget_alerts_topic_arn> --protocol sms --notification-endpoint <+number>`. SNS SMS to Indian numbers needs DLT registration and begins in the SMS sandbox; if nothing arrives, rely on email.
- Confirm the SNS subscription emails (two: Mumbai and us-east-1).
- In the SES console (Mumbai) wait for DKIM to show verified, then request production access.
- Save these outputs for step 7: `github_deploy_role_arn`, `instance_id`, `ssm_path`, `db_master_secret_arn`, `db_address`.

Check: the instance shows up in Systems Manager, and a second `terraform plan` shows no changes.

## 5. Secrets in SSM

Terraform creates the SecureString parameters under `/supporters/production/` with the value
`PLACEHOLDER-set-out-of-band` and never overwrites them. Set real values from your own machine:

```bash
pnpm --filter @supporters/api --silent keys:generate     # JWT_PRIVATE_KEY, JWT_KEY_ID, OTP_HMAC_KEY
openssl rand -base64 32                                    # TOTP_ENCRYPTION_KEY, PAYOUT_ENCRYPTION_KEY
openssl rand -hex 16                                       # VALKEY_PASSWORD, MEILI_MASTER_KEY
aws ssm put-parameter --name /supporters/production/<NAME> --type SecureString \
  --key-id alias/supporters-production --overwrite --value file://value.txt
```

Delete the temporary files afterwards. Also set `SMS_PROVIDER` (`connectotp`) and
`CONNECTOTP_API_KEY` (`sk_live_`). `MEILI_SEARCH_KEY` and `MEILI_INDEX_KEY` can hold a 16+ character
placeholder until step 8. 

**Closed test (no sign-ups, no SMS).** Set `SIGNUPS_ENABLED=false` and `SMS_PROVIDER=none` in SSM instead
of the ConnectOTP settings. Nobody can register, no OTP provider is needed, and testers get accounts
from `ops.sh create-user` (step 8). Password reset and account deletion need a code by SMS, so they do
not work in this mode. Before launch: set `SMS_PROVIDER=connectotp` with the live key and
`SIGNUPS_ENABLED=true`, redeploy, and delete the test accounts.

Leave Razorpay, RazorpayX, MSG91 and Sentry unset until you have them: the
related endpoints answer 503. When you set `PAYMENTS_PROVIDER=razorpay`, production also requires the
five `INVOICE_*` values or the API will not start.

## 6. Database role

From a Session Manager shell on the server (`aws ssm start-session --target <instance_id>`): read the master secret (`db_master_secret_arn`), create a `supporters_app` role (no superuser, CREATEDB or CREATEROLE) that owns the `supporters` database, because deploys run the migrations with this login, and store
`postgresql://supporters_app:<password>@<db-host>:5432/supporters?sslmode=verify-full` as `/supporters/production/DATABASE_URL`. See `infra/README.md`, step 9.

## 7. GitHub (a repository admin)

Settings → Environments → **New environment `production`**: add required reviewers, and under
"Deployment branches and tags" allow the branch `main` (manual runs and rollbacks) and tags `v*`.

| Where                                     | Name                                                     | Value                                        |
| ----------------------------------------- | -------------------------------------------------------- | -------------------------------------------- |
| Environment `production`, variable        | `AWS_DEPLOY_ROLE_ARN`                                    | Terraform output `github_deploy_role_arn`    |
| Environment `production`, variable        | `EC2_INSTANCE_ID`                                        | Terraform output `instance_id`               |
| Environment `production`, variable        | `PUBLIC_URL`                                             | `https://<domain>` (health check, rollback)  |
| Environment `production`, variable (opt.) | `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ORG`, `SENTRY_PROJECT` | for browser error reports                    |
| Environment `production`, secret (opt.)   | `SENTRY_AUTH_TOKEN`                                      | source map upload                            |
| Repository variable                       | `AWS_REGION`                                             | `ap-south-1`                                 |
| Repository variable                       | `DEPLOY_ENABLED`                                         | `true`, set last                             |

No AWS keys go into GitHub. Also protect `main` (pull request only, CI green) and restrict who can
create `v*` tags.

## 8. First release and first deploy

1. Open a PR `dev` → `main` and merge it with a **merge commit**.
2. Tag the merge commit and push the tag: `git tag v0.1.0 origin/main && git push origin v0.1.0`.
3. Approve the `production` deployment in Actions. CI builds the images, pushes them to ECR, and the server pulls them; the first run creates the volumes, runs all migrations and waits for `/health`. It refuses a commit that is not on `main`.
4. Create the search keys once, from a Session Manager shell: `sudo /opt/supporters/ops.sh production search-init`. Put the two keys in SSM and redeploy (Actions → Deploy → Run workflow on `main`).
5. Load reference data: `sudo /opt/supporters/ops.sh production seed-reference --production` (the categories are a starter list; replace them with the client's).
6. Create the first admin: `sudo /opt/supporters/ops.sh production create-admin --help`, then enrol TOTP on first sign-in.
7. Closed test only: create each tester with `sudo /opt/supporters/ops.sh production create-user --phone +91... --name "Test Buyer"`. The password is typed at a hidden prompt.

## 9. Smoke test

- `https://<domain>/health` returns `{"status":"ok"}`, and `ops.sh production status` shows every service healthy.
- `https://<domain>/` loads with its security headers; `/v1/docs` is **not** served.
- Sign up with a real phone, create a business, add a listing with a photo, follow, chat between two accounts, send an enquiry.
- Admin sign-in works from an allowed IP and is blocked from others.
- CloudWatch shows logs; trigger a test alarm.
- Do the RDS point-in-time restore drill before inviting users (`deploy/README.md`).

## SMS provider and domain notes

1. **SMS provider.** The API refuses the console SMS provider on deployed environments. Decision: use ConnectOTP for now (no DLT needed on our side; MSG91 and its DLT registration stay as the later provider). To enable it:
   1. Create an account at https://connectotp.com, buy prepaid credits and create a secret key with the `otp:send` scope. Cost is about 0.27 INR per SMS plus 18% GST; when credits run out OTPs silently stop arriving (the API logs `insufficient_credits` at fatal level and sends it to Sentry), so watch the balance.
   2. Store the key (never in git, chat or shell history you share): `aws ssm put-parameter --name /supporters/production/CONNECTOTP_API_KEY --type SecureString --key-id alias/supporters-production --overwrite --value "<sk_live_...>"` (use `--cli-input-json` or a prompt-read variable to keep it out of history).
   3. Set `SMS_PROVIDER=connectotp` the same way as the other parameters, then redeploy. Production refuses `sk_test_` keys at boot.
   4. Privacy: phone numbers and OTP codes are processed by ConnectOTP as a third party. List it in the privacy policy and the DPDP processing records before real users sign up.
2. **Domain consistency.** `apps/mobile/eas.json` still names `staging.supporters.in` and `supporters.in` for `EXPO_PUBLIC_API_URL`. If the client's domain differs, change those two values and set `EXPO_PUBLIC_WEB_ORIGIN` (for example `https://staging.<domain>`) on the profile; share links and the app's deep-link domain (`app.config.js`) follow it. The deep-link domain files on the web server must match.

## The mobile app

The EAS `production` profile uses `https://supporters.in/v1`, the live site. The `preview` profile
still points at `https://staging.supporters.in/v1`, which does not exist: test builds cannot reach an
API until the profile is changed or a staging environment is created.

## Cost and capacity

About $50-60 a month (an estimate; check the first bill): `t4g.small`, `db.t4g.micro`, single AZ, WAF.
The server has 2 GB of memory plus 2 GB of swap for six containers: watch the memory alarm. Grow to
`t4g.medium` at about 1-3k monthly active users.

## Rollback

Run the Deploy workflow on `main` with `image_tag` set to the previous tag (the run summary names it). Database migrations are forward-only: restore from the RDS point-in-time backup if one must be undone (`deploy/README.md`, "Restoring from backup").
