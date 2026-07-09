#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# CloudPulse-CICD - Smoke Test Script
# Validates the /health endpoint after staging deployment before promotion.
# Exits non-zero on failure so the Azure DevOps pipeline stage fails fast.
# ---------------------------------------------------------------------------

set -euo pipefail

# ---- Configuration ----
TARGET_URL="${1:-}"
MAX_RETRIES="${SMOKE_TEST_MAX_RETRIES:-5}"
RETRY_DELAY="${SMOKE_TEST_RETRY_DELAY:-10}"

if [[ -z "${TARGET_URL}" ]]; then
    echo "ERROR: No target URL provided."
    echo "Usage: ./smoke_test.sh https://<app-name>-staging.azurewebsites.net"
    exit 1
fi

HEALTH_ENDPOINT="${TARGET_URL%/}/health"

echo "=============================================="
echo " CloudPulse-CICD Smoke Test"
echo " Target: ${HEALTH_ENDPOINT}"
echo "=============================================="

attempt=1
while (( attempt <= MAX_RETRIES )); do
    echo "Attempt ${attempt}/${MAX_RETRIES}: Checking health endpoint..."

    http_status=$(curl -s -o /tmp/smoke_response.json -w "%{http_code}" \
        --max-time 10 "${HEALTH_ENDPOINT}" || echo "000")

    if [[ "${http_status}" == "200" ]]; then
        body=$(cat /tmp/smoke_response.json)
        status_value=$(echo "${body}" | grep -o '"status":[[:space:]]*"[^"]*"' | cut -d'"' -f4)

        if [[ "${status_value}" == "healthy" ]]; then
            echo "✅ Smoke test PASSED - service is healthy."
            echo "Response: ${body}"
            exit 0
        else
            echo "⚠️  HTTP 200 received but status field is not 'healthy': ${body}"
        fi
    else
        echo "⚠️  Received HTTP status: ${http_status}"
    fi

    if (( attempt < MAX_RETRIES )); then
        echo "Retrying in ${RETRY_DELAY}s..."
        sleep "${RETRY_DELAY}"
    fi

    ((attempt++))
done

echo "❌ Smoke test FAILED after ${MAX_RETRIES} attempts."
exit 1
