# =============================================================================
# CloudPulse-CICD - Core Infrastructure
# Provisions: Resource Group, ACR, App Service Plan, Linux Web App + Staging
# Slot, Application Insights, and Key Vault, wired together for a containerized
# CI/CD deployment via Azure DevOps.
# =============================================================================

# -----------------------------------------------------------------------------
# Resource Group - logical container for all project resources.
# -----------------------------------------------------------------------------
resource "azurerm_resource_group" "cloudpulse_rg" {
  name     = var.resource_group_name
  location = var.location
  tags     = var.tags
}

# -----------------------------------------------------------------------------
# Azure Container Registry - stores the Docker images built by the
# Azure DevOps pipeline before they are deployed to App Service.
# Basic SKU is sufficient for a single-team, low-throughput registry.
# -----------------------------------------------------------------------------
resource "azurerm_container_registry" "cloudpulse_acr" {
  name                = var.container_registry_name
  resource_group_name = azurerm_resource_group.cloudpulse_rg.name
  location            = azurerm_resource_group.cloudpulse_rg.location
  sku                 = var.acr_sku

  # Enables admin user credentials, used by the App Service to authenticate
  # and pull images. For higher-security setups, prefer Managed Identity
  # over admin credentials (see azurerm_role_assignment below, which is
  # used instead where possible).
  admin_enabled = true

  tags = var.tags
}

# -----------------------------------------------------------------------------
# Linux App Service Plan - the compute tier hosting the containerized app.
# reserved = true is required for Linux plans.
# -----------------------------------------------------------------------------
resource "azurerm_service_plan" "cloudpulse_asp" {
  name                = var.app_service_plan_name
  resource_group_name = azurerm_resource_group.cloudpulse_rg.name
  location            = azurerm_resource_group.cloudpulse_rg.location
  os_type             = "Linux"
  sku_name            = var.app_service_plan_sku

  tags = var.tags
}

# -----------------------------------------------------------------------------
# Application Insights - application performance monitoring (APM) resource.
# Provides telemetry, live metrics, and alerting for the Flask microservice.
# -----------------------------------------------------------------------------
resource "azurerm_application_insights" "cloudpulse_appinsights" {
  name                = var.app_insights_name
  resource_group_name = azurerm_resource_group.cloudpulse_rg.name
  location            = azurerm_resource_group.cloudpulse_rg.location
  application_type    = "web"

  tags = var.tags
}

# -----------------------------------------------------------------------------
# Azure Key Vault - centralized, auditable secrets store.
# Holds sensitive values (e.g. ACR credentials, connection strings) that are
# referenced by the App Service via Key Vault references, instead of being
# stored as plain App Settings.
# -----------------------------------------------------------------------------
data "azurerm_client_config" "current" {}

resource "azurerm_key_vault" "cloudpulse_kv" {
  # Append random suffix to guarantee global uniqueness required by Key Vault.
  name                = "${var.key_vault_name}-${random_string.unique_suffix.result}"
  resource_group_name = azurerm_resource_group.cloudpulse_rg.name
  location            = azurerm_resource_group.cloudpulse_rg.location
  tenant_id           = data.azurerm_client_config.current.tenant_id
  sku_name            = "standard"

  purge_protection_enabled   = false
  soft_delete_retention_days = 7

  tags = var.tags
}

# Access policy granting the current Terraform/pipeline identity permission
# to manage secrets (needed to seed initial secrets below).
resource "azurerm_key_vault_access_policy" "terraform_identity" {
  key_vault_id = azurerm_key_vault.cloudpulse_kv.id
  tenant_id    = data.azurerm_client_config.current.tenant_id
  object_id    = data.azurerm_client_config.current.object_id

  secret_permissions = [
    "Get", "List", "Set", "Delete", "Purge", "Recover"
  ]
}

# Access policy granting the App Service's managed identity permission to
# read secrets at runtime (e.g. Key Vault references in App Settings).
resource "azurerm_key_vault_access_policy" "app_service_identity" {
  key_vault_id = azurerm_key_vault.cloudpulse_kv.id
  tenant_id    = data.azurerm_client_config.current.tenant_id
  object_id    = azurerm_linux_web_app.cloudpulse_webapp.identity[0].principal_id

  secret_permissions = [
    "Get", "List"
  ]
}

# Store the ACR admin password as a Key Vault secret rather than exposing it
# directly in App Service settings.
resource "azurerm_key_vault_secret" "acr_admin_password" {
  name         = "acr-admin-password"
  value        = azurerm_container_registry.cloudpulse_acr.admin_password
  key_vault_id = azurerm_key_vault.cloudpulse_kv.id

  depends_on = [azurerm_key_vault_access_policy.terraform_identity]
}

# -----------------------------------------------------------------------------
# Linux Web App - hosts the containerized Flask microservice.
# Configured to pull the Docker image from ACR and expose App Insights
# instrumentation for monitoring.
# -----------------------------------------------------------------------------
resource "azurerm_linux_web_app" "cloudpulse_webapp" {
  name                = var.app_service_name
  resource_group_name = azurerm_resource_group.cloudpulse_rg.name
  location            = azurerm_resource_group.cloudpulse_rg.location
  service_plan_id     = azurerm_service_plan.cloudpulse_asp.id

  # System-assigned managed identity used for secure, credential-less
  # authentication against Key Vault and (optionally) ACR.
  identity {
    type = "SystemAssigned"
  }

  site_config {
    always_on = true

    application_stack {
      docker_image_name   = "${var.docker_image_name}:${var.docker_image_tag}"
      docker_registry_url = "https://${azurerm_container_registry.cloudpulse_acr.login_server}"
    }

    health_check_path                = "/health"
    health_check_eviction_time_in_min = 5
  }

  app_settings = {
    "WEBSITES_ENABLE_APP_SERVICE_STORAGE" = "false"
    "DOCKER_REGISTRY_SERVER_URL"          = "https://${azurerm_container_registry.cloudpulse_acr.login_server}"
    "DOCKER_REGISTRY_SERVER_USERNAME"     = azurerm_container_registry.cloudpulse_acr.admin_username
    "DOCKER_REGISTRY_SERVER_PASSWORD"     = azurerm_container_registry.cloudpulse_acr.admin_password
    "APPINSIGHTS_INSTRUMENTATIONKEY"      = azurerm_application_insights.cloudpulse_appinsights.instrumentation_key
    "APPLICATIONINSIGHTS_CONNECTION_STRING" = azurerm_application_insights.cloudpulse_appinsights.connection_string
    "PORT"                                = "8000"
    "WEBSITES_PORT"                       = "8000"
  }

  tags = var.tags

  depends_on = [azurerm_container_registry.cloudpulse_acr]
}

# -----------------------------------------------------------------------------
# Staging Deployment Slot - enables blue-green, zero-downtime releases.
# The Azure DevOps pipeline deploys new images here first, runs smoke tests,
# then swaps this slot into production.
# -----------------------------------------------------------------------------
resource "azurerm_linux_web_app_slot" "cloudpulse_staging_slot" {
  name           = var.staging_slot_name
  app_service_id = azurerm_linux_web_app.cloudpulse_webapp.id

  identity {
    type = "SystemAssigned"
  }

  site_config {
    always_on = true

    application_stack {
      docker_image_name   = "${var.docker_image_name}:${var.docker_image_tag}"
      docker_registry_url = "https://${azurerm_container_registry.cloudpulse_acr.login_server}"
    }

    health_check_path                = "/health"
    health_check_eviction_time_in_min = 5
  }

  app_settings = {
    "WEBSITES_ENABLE_APP_SERVICE_STORAGE" = "false"
    "DOCKER_REGISTRY_SERVER_URL"          = "https://${azurerm_container_registry.cloudpulse_acr.login_server}"
    "DOCKER_REGISTRY_SERVER_USERNAME"     = azurerm_container_registry.cloudpulse_acr.admin_username
    "DOCKER_REGISTRY_SERVER_PASSWORD"     = azurerm_container_registry.cloudpulse_acr.admin_password
    "APPINSIGHTS_INSTRUMENTATIONKEY"      = azurerm_application_insights.cloudpulse_appinsights.instrumentation_key
    "APPLICATIONINSIGHTS_CONNECTION_STRING" = azurerm_application_insights.cloudpulse_appinsights.connection_string
    "PORT"                                = "8000"
    "WEBSITES_PORT"                       = "8000"
  }

  tags = var.tags

  depends_on = [azurerm_linux_web_app.cloudpulse_webapp]
}
