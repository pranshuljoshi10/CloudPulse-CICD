# =============================================================================
# CloudPulse-CICD - Input Variables
# Centralizes all configurable names, regions, and SKUs for reusability
# across environments (dev/staging/prod) without editing resource code.
# =============================================================================

variable "resource_group_name" {
  description = "Name of the Azure Resource Group that contains all project resources."
  type        = string
  default     = "cloudpulse-rg"
}

variable "location" {
  description = "Azure region where all resources will be provisioned."
  type        = string
  default     = "East US"
}

variable "environment" {
  description = "Deployment environment tag (e.g. dev, staging, production)."
  type        = string
  default     = "production"
}

variable "container_registry_name" {
  description = "Name of the Azure Container Registry. Must be globally unique, alphanumeric only."
  type        = string
  default     = "cloudpulseacr"
}

variable "acr_sku" {
  description = "SKU for the Azure Container Registry."
  type        = string
  default     = "Basic"
}

variable "app_service_plan_name" {
  description = "Name of the Linux App Service Plan."
  type        = string
  default     = "cloudpulse-asp"
}

variable "app_service_plan_sku" {
  description = "SKU for the App Service Plan (e.g. B1, S1, P1v3). B1 is cost-effective for demo/staging workloads."
  type        = string
  default     = "B1"
}

variable "app_service_name" {
  description = "Name of the Azure Linux Web App. Must be globally unique (forms the *.azurewebsites.net URL)."
  type        = string
  default     = "cloudpulse-webapp"
}

variable "staging_slot_name" {
  description = "Name of the App Service deployment slot used for staging/blue-green releases."
  type        = string
  default     = "staging"
}

variable "docker_image_name" {
  description = "Name of the Docker image (repository) stored in ACR."
  type        = string
  default     = "cloudpulse"
}

variable "docker_image_tag" {
  description = "Tag of the Docker image to deploy initially. The pipeline overrides this on each release via Build ID."
  type        = string
  default     = "latest"
}

variable "key_vault_name" {
  description = "Name of the Azure Key Vault. Must be globally unique, 3-24 alphanumeric characters."
  type        = string
  default     = "cloudpulse-kv"
}

variable "app_insights_name" {
  description = "Name of the Azure Application Insights resource for monitoring and telemetry."
  type        = string
  default     = "cloudpulse-appinsights"
}

variable "tags" {
  description = "Common resource tags applied across all provisioned resources."
  type        = map(string)
  default = {
    project     = "CloudPulse-CICD"
    managed_by  = "Terraform"
    environment = "production"
  }
}
