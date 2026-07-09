#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# CloudPulse-CICD - Production Slot Swap Deployment Script
# Performs zero-downtime deployment by swapping the validated "staging" slot
# into "production" using Azure CLI. Intended to run in the Azure DevOps
# pipeline's Production stage, after manual approval and smoke tests pass.
# ---------------------------------------------------------------------------

set -euo pipefail

# ---- Required environment variables ----
: "${AZURE_RESOURCE_GROUP:?ERROR: AZURE_RESOURCE_GROUP is not set}"
: "${AZURE_APP_SERVICE_NAME:?ERROR: AZURE_APP_SERVICE_NAME is not set}"
: "${SOURCE_SLOT:=staging}"
: "${TARGET_SLOT:=production}"

echo "=============================================="
echo " CloudPulse-CICD Production Slot Swap"
echo " Resource Group : ${AZURE_RESOURCE_GROUP}"
echo " App Service    : ${AZURE_APP_SERVICE_NAME}"
echo " Source Slot    : ${SOURCE_SLOT}"
echo " Target Slot    : ${TARGET_SLOT}"
echo "=============================================="

# ---- Verify Azure CLI login (pipeline uses AzureCLI@2 task with service connection) ----
if ! az account show &>/dev/null; then
    echo "ERROR: Not logged into Azure CLI. Ensure the pipeline's service connection is configured."
    exit 1
fi

# ---- Pre-swap validation: confirm staging slot exists and is running ----
echo "Validating staging slot state..."
slot_state=$(az webapp show \
    --name "${AZURE_APP_SERVICE_NAME}" \
    --resource-group "${AZURE_RESOURCE_GROUP}" \
    --slot "${SOURCE_SLOT}" \
    --query "state" -o tsv)

if [[ "${slot_state}" != "Running" ]]; then
    echo "ERROR: Staging slot is not in 'Running' state (current: ${slot_state}). Aborting swap."
    exit 1
fi
echo "✅ Staging slot is running."

# ---- Perform the slot swap (staging -> production) ----
echo "Initiating slot swap..."
az webapp deployment slot swap \
    --name "${AZURE_APP_SERVICE_NAME}" \
    --resource-group "${AZURE_RESOURCE_GROUP}" \
    --slot "${SOURCE_SLOT}" \
    --target-slot "${TARGET_SLOT}"

echo "✅ Slot swap completed successfully."

# ---- Post-swap verification ----
echo "Verifying production slot health post-swap..."
PROD_URL="https://${AZURE_APP_SERVICE_NAME}.azurewebsites.net/health"

http_status=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "${PROD_URL}" || echo "000")

if [[ "${http_status}" == "200" ]]; then
    echo "✅ Production is healthy after swap (HTTP ${http_status})."
else
    echo "⚠️  WARNING: Production health check returned HTTP ${http_status} after swap."
    echo "Consider rolling back with: az webapp deployment slot swap --slot ${TARGET_SLOT} --target-slot ${SOURCE_SLOT}"
    exit 1
fi

echo "=============================================="
echo " Deployment to production completed successfully."
echo "=============================================="
