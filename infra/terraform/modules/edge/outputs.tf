output "app_distribution_id" {
  description = "Id of the app distribution (<domain>). Used by the 5xx alarm and cache invalidations."
  value       = one(aws_cloudfront_distribution.app[*].id)
}

output "app_distribution_arn" {
  description = "ARN of the app distribution."
  value       = one(aws_cloudfront_distribution.app[*].arn)
}

output "media_distribution_id" {
  description = "Id of the media distribution (media.<domain>)."
  value       = one(aws_cloudfront_distribution.media[*].id)
}

output "chat_key_group_id" {
  description = "Key group that signs chat attachment URLs; null while chat_signing_public_key_pem is empty."
  value       = local.signed_chat ? aws_cloudfront_key_group.chat[0].id : null
}

output "chat_public_key_id" {
  description = "Id of the CloudFront public key. The API passes it as the Key-Pair-Id of signed URLs; null while unset."
  value       = local.signed_chat ? aws_cloudfront_public_key.chat[0].id : null
}

output "web_acl_arn" {
  description = "ARN of the WAF web ACL."
  value       = aws_wafv2_web_acl.this.arn
}

output "certificate_validation_records" {
  description = "DNS records ACM needs to issue the certificate, for DNS hosted outside Route 53."
  value = [for option in aws_acm_certificate.this.domain_validation_options : {
    name    = trimsuffix(option.resource_record_name, ".")
    type    = option.resource_record_type
    value   = trimsuffix(option.resource_record_value, ".")
    ttl     = 300
    purpose = "ACM certificate validation for ${option.domain_name} (keep it: renewal uses it)"
  }]
}

output "dns_records" {
  description = "Records that point the public hostnames at CloudFront and the server."
  value = concat(
    var.cloudfront_enabled ? [
      { name = var.app_domain, type = "CNAME", value = aws_cloudfront_distribution.app[0].domain_name, ttl = 300, purpose = "web app and /v1 API" },
      { name = var.media_domain, type = "CNAME", value = aws_cloudfront_distribution.media[0].domain_name, ttl = 300, purpose = "media (uploads)" },
      ] : [
      { name = var.app_domain, type = "A", value = var.origin_ip, ttl = 300, purpose = "web app and /v1 API, straight to the server (temporary, until CloudFront is on)" },
    ],
    [{ name = var.origin_domain, type = "A", value = var.origin_ip, ttl = 300, purpose = "server origin (CloudFront connects here; Caddy gets its certificate for it)" }],
  )
}
