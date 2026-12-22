output "trail_bucket" {
  description = "Bucket that holds the CloudTrail logs."
  value       = aws_s3_bucket.trail.id
}

output "guardduty_detector_id" {
  description = "GuardDuty detector id."
  value       = aws_guardduty_detector.this.id
}

output "budget_alerts_topic_arn" {
  description = "SNS topic for the 90% budget alert. Subscribe a phone to it with `aws sns subscribe --protocol sms`."
  value       = aws_sns_topic.budget_alerts.arn
}
