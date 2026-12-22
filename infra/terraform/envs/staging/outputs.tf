output "instance_id" {
  description = "App server instance id. Connect with: aws ssm start-session --target <id>."
  value       = module.compute.instance_id
}

output "server_public_ip" {
  description = "Elastic IP of the app server."
  value       = module.compute.public_ip
}

output "db_address" {
  description = "RDS endpoint (private)."
  value       = module.database.address
}

output "db_master_secret_arn" {
  description = "Secrets Manager secret that holds the RDS master credentials (ARN only)."
  value       = module.database.master_secret_arn
}

output "ssm_path" {
  description = "Parameter Store prefix for this environment's secrets and config."
  value       = local.ssm_path
}

output "media_bucket" {
  description = "Name of the private media bucket."
  value       = module.storage.bucket_id
}

output "app_distribution_id" {
  description = "CloudFront distribution of the app (<domain>)."
  value       = module.edge.app_distribution_id
}

output "media_distribution_id" {
  description = "CloudFront distribution of media.<domain>."
  value       = module.edge.media_distribution_id
}

output "chat_public_key_id" {
  description = "CloudFront public key id for signing chat URLs (null until chat_signing_public_key_pem is set)."
  value       = module.edge.chat_public_key_id
}

output "github_deploy_role_arn" {
  description = "Role for GitHub Actions (OIDC) to assume when deploying to staging."
  value       = module.deploy_access.role_arn
}


output "ecr_repository_urls" {
  description = "ECR repository URL per image (null unless manage_account_resources is true)."
  value       = one(module.registry[*].repository_urls)
}

output "budget_alerts_topic_arn" {
  description = "SNS topic for the 90% budget alert; subscribe a phone with aws sns subscribe --protocol sms (null unless manage_account_resources is true)."
  value       = one(module.baseline[*].budget_alerts_topic_arn)
}

output "acm_validation_records" {
  description = "Add these first (external DNS), then run the full apply: it waits for the certificate."
  value       = module.edge.certificate_validation_records
}

output "dns_records" {
  description = "Every record to create at an external DNS host, all DNS only (never proxied)."
  value       = concat(module.edge.certificate_validation_records, module.edge.dns_records, flatten(module.email[*].dns_records))
}

output "dns_records_table" {
  description = "dns_records as a table: terraform output -raw dns_records_table"
  value = join("\n", concat(
    [format("%-6s %-60s %-80s %-5s %s", "TYPE", "NAME", "VALUE", "TTL", "PURPOSE")],
    [for r in concat(module.edge.certificate_validation_records, module.edge.dns_records, flatten(module.email[*].dns_records)) :
    format("%-6s %-60s %-80s %-5s %s", r.type, r.name, r.value, r.ttl, r.purpose)],
    ["", "All records: DNS only (grey cloud). Never proxied."],
  ))
}
