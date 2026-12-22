variable "bucket_name" {
  description = "Globally unique bucket name, for example supporters-production-media-<account-id>."
  type        = string
}

variable "cors_allowed_origins" {
  description = "Origins allowed to PUT to presigned URLs, for example [\"https://<domain>\"]."
  type        = list(string)
}

variable "noncurrent_version_days" {
  description = "Days to keep non-current object versions (the safety net against accidental deletes)."
  type        = number
  default     = 30
}

variable "public_tiering_after_days" {
  description = "Days before objects under public/ move to Intelligent-Tiering."
  type        = number
  default     = 30
}

variable "public_media_read" {
  description = "Allow a bucket policy that lets anyone read public/ (temporary, while CloudFront is off). New objects are then encrypted with S3-managed keys instead of the KMS key."
  type        = bool
  default     = false
}
