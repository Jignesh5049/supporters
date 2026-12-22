variable "region" {
  description = "Primary AWS region (Mumbai)."
  type        = string
  default     = "ap-south-1"
}

variable "domain" {
  description = "Public Route 53 hosted zone name the client owns, for example example.com. Appears as <domain> in the specs. The zone must already exist (see infra/README.md)."
  type        = string
}

variable "instance_type" {
  description = "App server size. t4g.large at launch."
  type        = string
  default     = "t4g.large"
}

variable "db_instance_class" {
  description = "RDS instance class. db.t4g.micro at launch."
  type        = string
  default     = "db.t4g.micro"
}

variable "ecr_repository_prefix" {
  description = "Namespace of the ECR repositories (<prefix>/api, <prefix>/web, ...). Shared by staging and production."
  type        = string
  default     = "supporters"
}

variable "origin_verify_rotation" {
  description = "Change (for example 2027-Q1) to rotate the X-Origin-Verify secret. The spec rotates it quarterly."
  type        = string
  default     = "initial"
}

variable "admin_allowed_ipv4_cidrs" {
  description = "IPv4 CIDRs allowed to reach /admin* and /v1/admin/* (client staff offices or a VPN). Empty blocks everyone."
  type        = list(string)
  default     = []
}

variable "admin_allowed_ipv6_cidrs" {
  description = "IPv6 CIDRs allowed to reach /admin* and /v1/admin/*."
  type        = list(string)
  default     = []
}

variable "chat_signing_public_key_pem" {
  description = "Public half of the key pair that signs 5-minute chat attachment URLs. Generate it out of band (openssl) and keep the private key in SSM. Empty leaves chat/ unserved."
  type        = string
  default     = ""
}

variable "cloudfront_price_class" {
  description = "CloudFront price class. PriceClass_200 includes India."
  type        = string
  default     = "PriceClass_200"
}

variable "auth_rate_limit" {
  description = "WAF: requests per client IP per 5 minutes to /v1/auth/* before blocking."
  type        = number
  default     = 300
}

variable "alert_emails" {
  description = "Addresses that receive CloudWatch alarm, GuardDuty and budget emails. Each must confirm the SNS subscription once."
  type        = list(string)
}

variable "monthly_budget_usd" {
  description = "Monthly cost target in USD. AWS Budgets alerts at 80% and 100%. The spec's launch estimate is about 70; leave room for traffic."
  type        = number
  default     = 100
}

variable "github_repository" {
  description = "GitHub repository (<org>/<repo>) whose production environment may assume the deploy role."
  type        = string
}

variable "dmarc_report_email" {
  description = "Mailbox for DMARC aggregate reports. Empty omits the rua tag."
  type        = string
  default     = ""
}

variable "manage_account_resources" {
  description = "Create the account-wide resources here: the ECR repositories, the SES domain identity and records, and the CloudTrail, GuardDuty and Budgets baseline. Exactly one root per account sets this to true; the other must leave it false (they would collide)."
  type        = bool
  default     = true
}

variable "dns_provider" {
  description = "Where the domain's DNS is hosted. route53: Terraform creates the records in an existing zone. external (for example Cloudflare, records DNS only): nothing is looked up or written; add the records from the dns_records output by hand, and the origin certificate uses HTTP-01."
  type        = string
  default     = "route53"

  validation {
    condition     = contains(["route53", "external"], var.dns_provider)
    error_message = "Use route53 or external."
  }
}

variable "app_zone_index" {
  description = "Which availability zone the app server runs in: 0 is ap-south-1a, 1 is ap-south-1b, 2 is ap-south-1c. Change it when RunInstances fails with InsufficientInstanceCapacity. Changing it on a running server replaces the server."
  type        = number
  default     = 0

  validation {
    condition     = contains([0, 1, 2], var.app_zone_index)
    error_message = "app_zone_index must be 0, 1 or 2."
  }
}

variable "cloudfront_enabled" {
  description = "Serve the site through CloudFront and WAF. Set it to false only until AWS verifies the account for CloudFront: <domain> then points straight at the server and public media is read from S3. Steps to turn it back on: docs/launch-log.md, Temporary direct mode."
  type        = bool
  default     = true
}

variable "direct_https_ipv4_cidrs" {
  description = "Who may reach the server while cloudfront_enabled is false. Everyone by default; list tester addresses (x.x.x.x/32) to restrict it."
  type        = list(string)
  default     = ["0.0.0.0/0"]
}
