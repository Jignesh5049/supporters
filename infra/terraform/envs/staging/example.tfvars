# Copy to terraform.tfvars (git-ignored) and replace the placeholders. No real values in git.

region = "ap-south-1"

# "route53" (Terraform creates the records) or "external" (you add them, for example in Cloudflare).
dns_provider = "route53"

# The public Route 53 hosted zone the client owns, for example "example.com".
domain = "<domain>"

# Launch tier. Move to the growth tier only when load needs it (product spec, Hosting on AWS).
instance_type     = "t4g.small"
db_instance_class = "db.t4g.micro"

# Change to rotate the X-Origin-Verify secret (the spec rotates it quarterly).
origin_verify_rotation = "initial"

# Client staff IPs (office or VPN egress) allowed to open /admin and /v1/admin. Empty blocks all.
admin_allowed_ipv4_cidrs = ["<office-or-vpn-ip>/32"]

# Public half of the chat URL signing key (generate with openssl; keep the private key in SSM).
# Leave empty until the key pair exists: chat/ is then not served by CloudFront at all.
chat_signing_public_key_pem = ""

# Alarm emails. Each address confirms an SNS subscription once.
alert_emails = ["<ops-mailbox>"]

# GitHub repository whose "staging" environment may deploy.
# With the ids GitHub puts in the token (sub_claim_prefix without "repo:"):
# gh api repos/<org>/<repo>/actions/oidc/customization/sub
github_repository = "<org>@<org-id>/<repo>@<repo-id>"

# Account-wide resources (ECR, SES, CloudTrail, GuardDuty, Budgets). True while staging is the only
# environment; keep it false in production then. Exactly one root per account.
manage_account_resources = true

# If this is the only environment and real users use it: keep it running all night and protect the data.
# night_schedule_enabled = false
# holds_real_data        = true
monthly_budget_usd = 50
dmarc_report_email = ""
