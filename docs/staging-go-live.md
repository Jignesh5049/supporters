# Staging go-live runbook

How to take `staging.<domain>` from nothing to a working site. Staging is the first environment, so
everything here is also the dress rehearsal for production. The long explanations live in
[`infra/README.md`](../infra/README.md) and [`deploy/README.md`](../deploy/README.md); this page is
the order to do things in and what to check after each step.

Nothing here has been applied to AWS yet. **Nobody runs `terraform apply` without reading the plan
first.** No real secret goes into git, a chat, a ticket or `terraform.tfvars`.

## 0. What must exist first (client)

| Needed                                                                                     | Why                                                                                            | Blocks           |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | ---------------- |
| AWS account owned by the client, root MFA on, Identity Center access for whoever applies   | Everything runs in it (Mumbai, `ap-south-1`)                                                   | step 2 onwards   |
| A domain, with access to its DNS (or to the registrar, for Route 53)                       | `staging.<domain>`, `media-staging.<domain>`, `origin-staging.<domain>`                        | step 2           |
| An ops mailbox for alarms (`alert_emails`)                                                 | SNS alarm and budget mails                                                                     | step 4           |
| The GitHub repository name and permission to create Environments                           | OIDC trust and the `staging` environment                                                       | step 7           |
| ConnectOTP account, prepaid credits and an `otp:send` secret key (MSG91 + DLT comes later) | Real OTP SMS. **Without an SMS provider nobody can sign up on staging** (see "OTP on staging") | sign-up          |
| SES production access                                                                      | Real email. Until it is granted, mail goes only to verified addresses                          | email            |
| Razorpay and RazorpayX test keys (`rzp_test_`)                                             | Premium and payout flows against the real providers                                            | Premium, payouts |

## 1. Tools on the machine that runs Terraform

- Terraform 1.17, AWS CLI v2, `jq`, `openssl`. Optional: `tflint`, `trivy`.
- Keep provider downloads off a small system drive: `export TF_PLUGIN_CACHE_DIR=<big-drive>/.terraform-plugin-cache`.
- Sign in with Identity Center, no long-lived keys: `aws sso login --profile <profile>`, then `export AWS_PROFILE=<profile>`.

## 2. DNS

Choose where the domain's DNS lives and set `dns_provider` in `terraform.tfvars`.

**External DNS, for example Cloudflare (`dns_provider = "external"`, the choice for `supporters.in`).** Nothing to create up front and no name server change. Terraform writes no records; you add them in step 4. Every record must be **DNS only (grey cloud), never proxied**: a proxied record breaks CloudFront, certificate validation and the origin certificate. Before you start, check the zone for existing records with the same names (`_dmarc`, `mail`, `staging`) and for CAA records; if there are CAA records they must allow `amazon.com` and `letsencrypt.org`.

**Route 53 (`dns_provider = "route53"`, the default).**

1. `aws route53 create-hosted-zone --name <domain> --caller-reference "$(date +%s)"`.
2. Copy the four name servers to the registrar.
3. Wait until `dig NS <domain>` shows them. **Certificates cannot validate until delegation works.** Skip the record steps marked "external DNS" below.

## 3. Remote state (once per account)

```bash
cd infra/terraform/bootstrap
cp example.tfvars terraform.tfvars      # set state_bucket_name
terraform init && terraform plan -out=tfplan   # read it
terraform apply tfplan
```

Back up `terraform.tfstate` from this folder (bootstrap keeps local state). Note the outputs: bucket, lock table, region, KMS key.

## 4. Staging infrastructure

```bash
cd infra/terraform/envs/staging
cp example.backend.hcl backend.hcl      # fill from the bootstrap outputs
cp example.tfvars terraform.tfvars      # domain, alert_emails, github_repository, admin IPs
terraform init -backend-config=backend.hcl
terraform plan -out=tfplan
terraform apply tfplan
```

**External DNS: apply in two passes.** The full apply waits for the certificate, so create it first and add its validation records.

1. `terraform apply -target=module.edge.aws_acm_certificate.this` (the plan shows 1 resource; Terraform warns that targeting is in use, which is expected).
2. `terraform output acm_validation_records` shows two CNAMEs. Add them in Cloudflare: type CNAME, DNS only, TTL Auto. Keep them permanently; certificate renewal uses them.
3. `terraform plan -out=tfplan` and `terraform apply tfplan`. It waits (usually minutes, up to 75) until ACM sees the records. If it times out, check the records and apply again.
4. `terraform output -raw dns_records_table` prints every record. Add the rest before the first deploy: `staging` and `media-staging` CNAMEs, the `origin-staging` A record, three DKIM CNAMEs, the `mail` MX (server without the "(priority 10)", priority 10) and TXT, and `_dmarc`.
5. Check: `nslookup -type=CNAME staging.<domain> 1.1.1.1` shows the `cloudfront.net` name, and `nslookup origin-staging.<domain> 1.1.1.1` shows the server's Elastic IP, not a Cloudflare address.


`example.tfvars` sets `manage_account_resources = true`: while staging is the only environment it owns the ECR repositories (images to deploy), the SES identity and records, CloudTrail, GuardDuty and the budget (`monthly_budget_usd`, default 50). Without it there is nowhere to push images. When production is applied, set it to `false` there.

In the plan, expect: one VPC (`10.30.0.0/16`), one EC2 `t4g.small`, one RDS `db.t4g.micro`, S3, CloudFront, WAF, an SES identity and the SSM parameters (with external DNS: about 160 resources, no Route 53 records, one extra security-group rule for port 80). CloudFront takes 10 to 15 minutes. Commit the generated `.terraform.lock.hcl`.

Then:

- Subscribe your phone to the 90% budget alert (not done by Terraform, so the number stays out of code and state): `aws sns subscribe --topic-arn <budget_alerts_topic_arn> --protocol sms --notification-endpoint <+number>`. SNS SMS to Indian numbers needs DLT registration and begins in the SMS sandbox; if the test message never arrives, rely on email.
- Confirm the SNS subscription emails (two: Mumbai and us-east-1).
- In the SES console (Mumbai) wait for DKIM to show verified, then request production access.
- Save these outputs for step 7: `github_deploy_role_arn`, `instance_id`, `ssm_path`, `ecr_repository_urls`, `db_master_secret_arn`.

Check: the instance shows up in Systems Manager, and a second `terraform plan` shows no changes.

## 5. Secrets in SSM

Terraform creates every SecureString under `/supporters/staging/` with the value `PLACEHOLDER-set-out-of-band` and never overwrites it. Generate and set real values from your own machine:

```bash
pnpm --filter @supporters/api --silent keys:generate     # JWT_PRIVATE_KEY, JWT_KEY_ID, OTP_HMAC_KEY
openssl rand -base64 32                                    # TOTP_ENCRYPTION_KEY, PAYOUT_ENCRYPTION_KEY
openssl rand -hex 16                                       # VALKEY_PASSWORD, MEILI_MASTER_KEY
aws ssm put-parameter --name /supporters/staging/<NAME> --type SecureString \
  --key-id alias/supporters-staging --overwrite --value file://value.txt
```

Delete the temporary files afterwards. `MEILI_SEARCH_KEY` and `MEILI_INDEX_KEY` can hold a 16+ character placeholder until step 8. Leave the Razorpay, RazorpayX, MSG91, ConnectOTP and Sentry parameters unset until you have them: the app boots without them and the related endpoints answer 503.

## 6. Database role

From a Session Manager shell on the server (`aws ssm start-session --target <instance_id>`): read the master secret (`db_master_secret_arn`), create a least-privilege `supporters_app` role (CONNECT and DML only), and store
`postgresql://supporters_app:<password>@<db-host>:5432/supporters?sslmode=verify-full` as `/supporters/staging/DATABASE_URL`. `verify-full` needs the RDS CA bundle in the API image (see `infra/README.md`, step 9).

## 7. GitHub

Settings, Secrets and variables, Actions:

| Where                 | Name                  | Value                                                                         |
| --------------------- | --------------------- | ----------------------------------------------------------------------------- |
| Repository variable   | `DEPLOY_ENABLED`      | `true` (set this last)                                                        |
| Repository variable   | `AWS_REGION`          | `ap-south-1`                                                                  |
| Environment `staging` | `AWS_DEPLOY_ROLE_ARN` | `github_deploy_role_arn`                                                      |
| Environment `staging` | `EC2_INSTANCE_ID`     | `instance_id`                                                                 |
| Environment `staging` | `PUBLIC_URL`          | `https://staging.<domain>` (enables the outside-in health check and rollback) |

Create the `staging` Environment first, so the OIDC subject `repo:<org>/<repo>:environment:staging` matches.

## 8. First deploy

1. Merge to `dev`, or run Actions, Deploy, Run workflow, environment `staging`. The first run creates the volumes, runs all migrations, starts the stack and waits for `/health`; it rolls back by itself if the stack is unhealthy. The log names the problem.
2. Create the scoped search keys once, from a Session Manager shell: `sudo /opt/supporters/ops.sh staging search-init`. Put the two printed keys in SSM (`MEILI_SEARCH_KEY`, `MEILI_INDEX_KEY`) and deploy again.
3. Load reference data (states, cities, starter categories), needed before sign-up and onboarding work: `sudo /opt/supporters/ops.sh staging seed-reference`. It is idempotent and creates no users.
4. Create the first admin: `sudo /opt/supporters/ops.sh staging create-admin --help`, then enrol TOTP on first sign-in.

## 9. Smoke test

- `https://staging.<domain>/health` returns `{"status":"ok"}`, and `/ready` shows database, Valkey and queue ok.
- `https://staging.<domain>/` loads and the security headers are present.
- Sign up (see "OTP on staging"), create a business, add a listing with a photo (the media job needs the worker), follow, chat between two accounts, send an enquiry.
- Admin sign-in works from an allowed IP and is blocked from others.
- CloudWatch shows logs; trigger a test alarm; Sentry receives a test error if a DSN is set.
- `GET /v1/docs` works on staging (OpenAPI is served outside production only).

## Known gaps to close before this works end to end

1. **OTP on staging.** The API refuses the console SMS provider on deployed environments. Decision: use ConnectOTP for now (no DLT needed on our side; MSG91 and its DLT registration stay as the later provider). To enable it:
   1. Create an account at https://connectotp.com, buy prepaid credits and create a secret key with the `otp:send` scope. Cost is about 0.27 INR per SMS plus 18% GST; when credits run out OTPs silently stop arriving (the API logs `insufficient_credits` at fatal level and sends it to Sentry), so watch the balance.
   2. Store the key (never in git, chat or shell history you share): `aws ssm put-parameter --name /supporters/staging/CONNECTOTP_API_KEY --type SecureString --overwrite --value "<sk_live_...>"` (use `--cli-input-json` or a prompt-read variable to keep it out of history).
   3. Set `SMS_PROVIDER=connectotp` for staging the same way as the other parameters, then redeploy. Staging accepts `sk_test_` keys (nothing is sent); production refuses them at boot.
   4. Privacy: phone numbers and OTP codes are processed by ConnectOTP as a third party. List it in the privacy policy and the DPDP processing records before real users sign up.
2. **Domain consistency.** `apps/mobile/eas.json` still names `staging.supporters.in` and `supporters.in` for `EXPO_PUBLIC_API_URL`. If the client's domain differs, change those two values and set `EXPO_PUBLIC_WEB_ORIGIN` (for example `https://staging.<domain>`) on the profile; share links and the app's deep-link domain (`app.config.js`) follow it. The deep-link domain files on the web server must match.

## Pointing the app at staging

The EAS `preview` profile uses `https://staging.supporters.in/v1`. Build per [release.md](release.md), "Test builds on your phone".

## Cost and cleanup

**Launch decision: one environment.** The staging root is the live (canary) environment for real users, on a budget of about $45-50/month: `t4g.small`, `db.t4g.micro`, WAF on, single AZ. Set `night_schedule_enabled = false` (always on), `holds_real_data = true` (7-day backups, deletion protection, final snapshot, server snapshots), `manage_account_resources = true` and keep `monthly_budget_usd = 50`. The estimate is tight: expect about $50-60 with public IPv4, KMS keys, GuardDuty and logs, so watch the first bill. The production root stays unapplied until usage grows (about 1-3k MAU: `t4g.medium`; about 10k: split staging and production). Note the app still runs with `NODE_ENV=staging` here (it comes from the deploy environment), which refuses live Razorpay keys, accepts `sk_test_` SMS keys and serves `/v1/docs`; settle that before taking payments.

Without those settings staging stops nightly (22:00 to 08:00 IST) by default (`night_schedule_enabled`). The cost table in `infra/README.md` has the staging line. With `holds_real_data = true` do not tear down. Otherwise, tear down with `terraform destroy` only from `envs/staging`, after reading the plan; production state is a different root and key.

## Rollback

Run the Deploy workflow with `image_tag` set to the previous tag (the run summary names it). Database migrations are forward-only: restore from the RDS point-in-time backup if one must be undone (`deploy/README.md`, "Restoring from backup").
