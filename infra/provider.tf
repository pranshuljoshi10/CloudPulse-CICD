# =============================================================================
# CloudPulse-CICD - Terraform Provider Configuration
# Configures the AzureRM provider and remote state backend.
# =============================================================================

terraform {
  required_version = ">= 1.7.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.110"
    }
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }

  # -----------------------------------------------------------------------
  # Remote state backend - Azure Storage Account.
  # Storing state remotely (instead of locally) allows the Azure DevOps
  # pipeline and multiple engineers to safely share and lock state.
  # Create this storage account once, manually, before first `terraform init`.
  # -----------------------------------------------------------------------
  backend "azurerm" {
    resource_group_name  = "cloudpulse-tfstate-rg"
    storage_account_name = "cloudpulsetfstate"
    container_name       = "tfstate"
    key                  = "cloudpulse-cicd.terraform.tfstate"
  }
}

# -----------------------------------------------------------------------------
# AzureRM Provider - authenticates via Azure CLI locally, or via
# Service Principal environment variables (ARM_CLIENT_ID, ARM_CLIENT_SECRET,
# ARM_SUBSCRIPTION_ID, ARM_TENANT_ID) when run inside the Azure DevOps pipeline.
# -----------------------------------------------------------------------------
provider "azurerm" {
  features {
    key_vault {
      # Ensures Key Vault is purged (not just soft-deleted) when destroyed
      # in non-production/demo environments.
      purge_soft_delete_on_destroy    = true
      recover_soft_deleted_key_vaults = true
    }

    resource_group {
      prevent_deletion_if_contains_resources = false
    }
  }
}

# Used to generate a unique suffix for globally-unique resource names
# (Key Vault and ACR names must be globally unique across Azure).
resource "random_string" "unique_suffix" {
  length  = 5
  special = false
  upper   = false
}
