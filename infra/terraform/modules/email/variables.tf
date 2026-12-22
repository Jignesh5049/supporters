variable "domain" {
  description = "Sending domain, the same <domain> the product uses."
  type        = string
}

variable "zone_id" {
  description = "Route 53 hosted zone id of the domain. Unused (empty) when manage_dns is false."
  type        = string
  default     = ""
}

variable "dmarc_policy" {
  description = "DMARC policy: none (monitor), quarantine or reject."
  type        = string
  default     = "none"

  validation {
    condition     = contains(["none", "quarantine", "reject"], var.dmarc_policy)
    error_message = "Use none, quarantine or reject."
  }
}

variable "dmarc_report_email" {
  description = "Mailbox that receives DMARC aggregate reports. Empty omits the rua tag."
  type        = string
  default     = ""
}

variable "manage_dns" {
  description = "Create the records in the Route 53 zone. False when DNS is hosted elsewhere: the records are then published through the dns_records output and added by hand."
  type        = bool
  default     = true
}
