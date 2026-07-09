# =============================================================================
# CloudPulse-CICD - Terraform Outputs
# Exposes key resource attributes needed by the Azure DevOps pipeline and
# for post-provisioning verification.
# =============================================================================

output "resource_group_name" {
  description = "Name of the provisioned resource group."
  value       = azurerm_resource_group.cloudpulse_rg.name
}

output "acr_login_server" {
  description = "Login server URL of the Azure Container Registry, used by the pipeline to tag and push images."
  value       = azurerm_container_registry.cloudpulse_acr.login_server
}

output "acr_admin_username" {
  description = "Admin username for the Azure Container Registry."
  value       = azurerm_container_registry.cloudpulse_acr.admin_username
  sensitive   = true
}

output "app_service_name" {
  description = "Name of the deployed Azure Linux Web App."
  value       = azurerm_linux_web_app.cloudpulse_webapp.name
}

output "app_service_default_hostname" {
  description = "Default production URL of the App Service."
  value       = "https://${azurerm_linux_web_app.cloudpulse_webapp.default_hostname}"
}

output "app_service_staging_slot_hostname" {
  description = "URL of the staging deployment slot, used for smoke testing before slot swap."
  value       = "https://${azurerm_linux_web_app_slot.cloudpulse_staging_slot.default_hostname}"
}

output "app_service_identity_principal_id" {
  description = "Principal ID of the App Service's system-assigned managed identity."
  value       = azurerm_linux_web_app.cloudpulse_webapp.identity[0].principal_id
}

output "key_vault_name" {
  description = "Name of the provisioned Azure Key Vault."
  value       = azurerm_key_vault.cloudpulse_kv.name
}

output "key_vault_uri" {
  description = "URI of the Azure Key Vault, used for secret retrieval and Key Vault references."
  value       = azurerm_key_vault.cloudpulse_kv.vault_uri
}

output "app_insights_instrumentation_key" {
  description = "Instrumentation key for Azure Application Insights."
  value       = azurerm_application_insights.cloudpulse_appinsights.instrumentation_key
  sensitive   = true
}

output "app_insights_connection_string" {
  description = "Full connection string for Azure Application Insights."
  value       = azurerm_application_insights.cloudpulse_appinsights.connection_string
  sensitive   = true
}
