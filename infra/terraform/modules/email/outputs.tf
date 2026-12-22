output "identity_arn" {
  description = "ARN of the SES domain identity."
  value       = aws_sesv2_email_identity.this.arn
}

output "dns_records" {
  description = "SES DKIM, MAIL FROM, SPF and DMARC records, for DNS hosted outside Route 53."
  value = concat(
    [for i in range(3) : {
      name    = "${aws_sesv2_email_identity.this.dkim_signing_attributes[0].tokens[i]}._domainkey.${var.domain}"
      type    = "CNAME"
      value   = "${aws_sesv2_email_identity.this.dkim_signing_attributes[0].tokens[i]}.dkim.amazonses.com"
      ttl     = 600
      purpose = "SES DKIM"
    }],
    [
      { name = local.mail_from_domain, type = "MX", value = "feedback-smtp.${data.aws_region.current.region}.amazonses.com (priority 10)", ttl = 600, purpose = "SES MAIL FROM" },
      { name = local.mail_from_domain, type = "TXT", value = "v=spf1 include:amazonses.com ~all", ttl = 600, purpose = "SPF for MAIL FROM" },
      { name = "_dmarc.${var.domain}", type = "TXT", value = local.dmarc_record, ttl = 600, purpose = "DMARC (add only if none exists)" },
    ],
  )
}
