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
  description = "App server size. t4g.small for staging."
  type        = string
  default     = "t4g.small"
}

variable "db_instance_class" {
  description = "RDS instance class. db.t4g.micro at launch."
  type        = string
  default     = "db.t4g.micro"
}

variable "ecr_repository_prefix" {
  description = "Namespace of the ECR repositories (<prefix>/api, <prefix>/web, ...). Shared by staging and production; the production stack creates the repositories."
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

variable "github_repository" {
  description = "GitHub repository (<org>/<repo>) whose staging environment may assume the deploy role."
  type        = string
}


variable "night_schedule_enabled" {
  description = "Stop the staging server and database at night (22:00 IST) and start them in the morning (08:00 IST). Set false to keep staging running."
  type        = bool
  default     = true
}

variable "night_schedule_stop_hour" {
  description = "Hour (IST) when staging stops."
  type        = number
  default     = 22
}

variable "night_schedule_start_hour" {
  description = "Hour (IST) when staging starts; the database starts one hour earlier."
  type        = number
  default     = 8
}

variable "manage_account_resources" {
  description = "Create the account-wide resources here: the ECR repositories, the SES domain identity and records, and the CloudTrail, GuardDuty and Budgets baseline. Exactly one root per account sets this to true; the other must leave it false (they would collide)."
  type        = bool
  default     = false
}

variable "monthly_budget_usd" {
  description = "Monthly cost target in USD when manage_account_resources is true. AWS Budgets alerts at 80%, 90% and 100%."
  type        = number
  default     = 50
}

variable "dmarc_report_email" {
  description = "Mailbox for DMARC aggregate reports when manage_account_resources is true. Empty omits the rua tag."
  type        = string
  default     = ""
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

variable "holds_real_data" {
  description = "Set true when real users use this environment: 7-day database backups with point-in-time recovery, deletion protection and a final snapshot on the database, daily server snapshots and termination protection."
  type        = bool
  default     = false
}
