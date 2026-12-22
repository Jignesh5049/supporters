data "aws_caller_identity" "current" {}

locals {
  environment = "production"
  route53     = var.dns_provider == "route53"
  zone_id     = local.route53 ? data.aws_route53_zone.this[0].zone_id : ""
  name        = "supporters-${local.environment}"
  ssm_path    = "/supporters/${local.environment}"
  account_id  = data.aws_caller_identity.current.account_id

  # <domain> in the specs: the app and API live on the zone apex, media and the origin on subdomains.
  app_domain    = var.domain
  media_domain  = "media.${var.domain}"
  origin_domain = "origin.${var.domain}"

  # Virtual-hosted S3 URL: presigned uploads go here, and direct mode reads public media from it.
  bucket_origin = "https://${local.media_bucket_name}.s3.${var.region}.amazonaws.com"

  # Known up front so the instance role can reference the bucket before the bucket module exists.
  media_bucket_name = "${local.name}-media-${local.account_id}"
  ecr_registry      = "${local.account_id}.dkr.ecr.${var.region}.amazonaws.com"
}

# The hosted zone is created by hand once, because delegating its name servers at the registrar
# is a manual step that must finish before certificates can validate.
data "aws_route53_zone" "this" {
  count = local.route53 ? 1 : 0

  name         = var.domain
  private_zone = false
}

module "secrets" {
  source = "../../modules/secrets"

  name                   = local.name
  ssm_path               = local.ssm_path
  origin_verify_rotation = var.origin_verify_rotation

  config_values = {
    NODE_ENV           = local.environment
    APP_ORIGIN         = "https://${local.app_domain}"
    TRUST_PROXY        = var.cloudfront_enabled ? "2" : "1" # CloudFront + Caddy, or Caddy alone
    S3_BUCKET          = local.media_bucket_name
    S3_REGION          = var.region
    MEDIA_PUBLIC_URL   = var.cloudfront_enabled ? "https://${local.media_domain}" : local.bucket_origin
    CSP_UPLOAD_ORIGINS = local.bucket_origin
    EMAIL_PROVIDER     = "ses"
    EMAIL_FROM         = "no-reply@${var.domain}"
    SES_REGION         = var.region
    DB_HOST            = module.database.address
    DB_PORT            = tostring(module.database.port)
    DB_NAME            = "supporters"
    DB_MASTER_SECRET   = module.database.master_secret_arn
    ORIGIN_DOMAIN      = var.cloudfront_enabled ? local.origin_domain : local.app_domain
    ORIGIN_MODE        = var.cloudfront_enabled ? "cloudfront" : "direct"
    CADDY_TLS_MODE     = local.route53 ? "route53" : "http01"
    ACME_DNS_ZONE_ID   = local.route53 ? local.zone_id : "unused"
    SSM_PATH           = local.ssm_path
    ECR_REGISTRY       = local.ecr_registry
    ECR_REPOSITORY_NS  = var.ecr_repository_prefix

    CLOUDFRONT_KEY_PAIR_ID = coalesce(module.edge.chat_public_key_id, "not-configured")
  }
}

module "network" {
  source = "../../modules/network"

  allow_acme_http         = !local.route53
  direct_https_ipv4_cidrs = var.cloudfront_enabled ? [] : var.direct_https_ipv4_cidrs

  name                 = local.name
  flow_log_kms_key_arn = module.secrets.kms_key_arn

  # ap-south-1c is a fallback for the app server: 1a and 1b both ran out of t4g capacity on 2026-12-22.
  extra_public_azs    = ["ap-south-1c"]
  public_subnet_cidrs = ["10.20.0.0/24", "10.20.1.0/24", "10.20.2.0/24"]
}

module "compute" {
  source = "../../modules/compute"

  name              = local.name
  instance_type     = var.instance_type
  subnet_id         = module.network.public_subnet_ids[var.app_zone_index]
  security_group_id = module.network.app_security_group_id

  ssm_path         = local.ssm_path
  ssm_kms_key_arn  = module.secrets.kms_key_arn
  log_group_prefix = local.ssm_path

  s3_bucket_arn       = "arn:aws:s3:::${local.media_bucket_name}"
  s3_kms_key_arn      = module.storage.kms_key_arn
  ses_identity_arns   = ["arn:aws:ses:${var.region}:${local.account_id}:identity/${var.domain}"]
  ecr_repository_arns = ["arn:aws:ecr:${var.region}:${local.account_id}:repository/${var.ecr_repository_prefix}/*"]
  ecr_registry        = local.ecr_registry

  acme_route53_zone_arn       = local.route53 ? data.aws_route53_zone.this[0].arn : ""
  acme_challenge_record_names = local.route53 ? ["_acme-challenge.${local.origin_domain}"] : []
}

module "database" {
  source = "../../modules/database"

  name              = local.name
  subnet_ids        = module.network.private_subnet_ids
  security_group_id = module.network.db_security_group_id
  instance_class    = var.db_instance_class
}

module "storage" {
  source = "../../modules/storage"

  bucket_name          = local.media_bucket_name
  cors_allowed_origins = ["https://${local.app_domain}"]
  public_media_read    = !var.cloudfront_enabled
}

module "edge" {
  source = "../../modules/edge"

  providers = {
    aws           = aws
    aws.us_east_1 = aws.us_east_1
  }

  cloudfront_enabled = var.cloudfront_enabled

  name          = local.name
  manage_dns    = local.route53
  zone_id       = local.zone_id
  app_domain    = local.app_domain
  media_domain  = local.media_domain
  origin_domain = local.origin_domain
  origin_ip     = module.compute.public_ip

  origin_verify_value = module.secrets.origin_verify_value

  bucket_id                   = module.storage.bucket_id
  bucket_arn                  = module.storage.bucket_arn
  bucket_regional_domain_name = module.storage.bucket_regional_domain_name
  bucket_base_policy_json     = module.storage.base_policy_json

  price_class                 = var.cloudfront_price_class
  admin_allowed_ipv4_cidrs    = var.admin_allowed_ipv4_cidrs
  admin_allowed_ipv6_cidrs    = var.admin_allowed_ipv6_cidrs
  auth_rate_limit             = var.auth_rate_limit
  chat_signing_public_key_pem = var.chat_signing_public_key_pem
}

# The registry is shared with staging: the same image is promoted from staging to production.
module "registry" {
  count = var.manage_account_resources ? 1 : 0

  source = "../../modules/registry"

  prefix      = var.ecr_repository_prefix
  kms_key_arn = module.secrets.kms_key_arn
}

module "monitoring" {
  source = "../../modules/monitoring"

  providers = {
    aws           = aws
    aws.us_east_1 = aws.us_east_1
  }

  name             = local.name
  log_group_prefix = local.ssm_path
  kms_key_arn      = module.secrets.kms_key_arn
  alert_emails     = var.alert_emails
  app_environment  = local.environment

  instance_id                = module.compute.instance_id
  db_identifier              = module.database.identifier
  cloudfront_distribution_id = module.edge.app_distribution_id
  edge_alarm_enabled         = var.cloudfront_enabled
}

# Account-wide protections. Staging does not repeat them: one trail and one detector per account.
module "baseline" {
  count = var.manage_account_resources ? 1 : 0

  source = "../../modules/baseline"

  name               = "supporters"
  kms_key_arn        = module.secrets.kms_key_arn
  alerts_topic_arn   = module.monitoring.alerts_topic_arn
  monthly_budget_usd = var.monthly_budget_usd
  budget_emails      = var.alert_emails
}

module "deploy_access" {
  source = "../../modules/deploy-access"

  name                = local.name
  github_repository   = var.github_repository
  github_subjects     = ["environment:${local.environment}"]
  ecr_repository_arns = ["arn:aws:ecr:${var.region}:${local.account_id}:repository/${var.ecr_repository_prefix}/*"]
  instance_arn        = module.compute.instance_arn
}

module "email" {
  count = var.manage_account_resources ? 1 : 0

  source = "../../modules/email"

  domain             = var.domain
  manage_dns         = local.route53
  zone_id            = local.zone_id
  dmarc_report_email = var.dmarc_report_email
}
