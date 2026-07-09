/**
 * CloudPulse-CICD — Metrics page behavior
 *
 * Raw Metrics panel is wired to the real /metrics endpoint (Prometheus
 * text format) via CP.fetchText.
 *
 * NOTE: The backend does not yet expose a metrics-summary endpoint, so
 * the KPI cards and Request Breakdown table render graceful placeholders
 * ("—" / "not available") instead of live data. When a summary endpoint
 * is added, restore a getMetricsSummary() that calls
 * CP.fetchJSON(CFG.endpoints.<summaryEndpoint>) and re-wire renderSummary().
 */
(function () {
  "use strict";

  var CP = window.CloudPulse;
  var CFG = window.CLOUDPULSE_CONFIG;
  if (!CP || !CFG) return;

  var els = {
    lastScraped: document.getElementById("metrics-last-scraped-value"),

    requestsCard: document.getElementById("card-metrics-requests"),
    requestsValue: document.getElementById("card-metrics-requests-value"),
    errorRateCard: document.getElementById("card-metrics-error-rate"),
    errorRateValue: document.getElementById("card-metrics-error-rate-value"),
    responseTimeCard: document.getElementById("card-metrics-response-time"),
    responseTimeValue: document.getElementById("card-metrics-response-time-value"),
    connectionsCard: document.getElementById("card-metrics-connections"),
    connectionsValue: document.getElementById("card-metrics-connections-value"),

    tableBody: document.getElementById("metrics-table-body"),

    rawBody: document.getElementById("metrics-raw-body"),
    rawCopyBtn: document.getElementById("metrics-raw-copy-btn"),

    refreshBtn: document.getElementById("metrics-refresh-btn"),
    refreshIcon: document.getElementById("metrics-refresh-icon")
  };

  var lastRawText = null;
  var isLoading = false;

  function clearSkeleton(el) {
    if (el) el.classList.remove("skeleton");
  }

  // Sets a neutral "—" placeholder on a KPI card value (distinct from a
  // failed-fetch error state — the summary endpoint simply doesn't exist
  // on the backend yet).
  function setCardPlaceholder(valueEl) {
    clearSkeleton(valueEl);
    if (!valueEl) return;
    valueEl.className = "card__value";
    valueEl.textContent = "—";
  }

  function getMetricsRaw() {
    return CP.fetchText(CFG.endpoints.metrics);
  }

  // No /metrics/summary endpoint exists on the backend yet, so the KPI
  // cards and Request Breakdown table render graceful placeholders
  // instead of attempting a fetch.
  function renderSummaryPlaceholder() {
    setCardPlaceholder(els.requestsValue);
    setCardPlaceholder(els.errorRateValue);
    setCardPlaceholder(els.responseTimeValue);
    setCardPlaceholder(els.connectionsValue);

    if (els.tableBody) {
      els.tableBody.innerHTML = '<tr><td colspan="4">Metrics summary not available</td></tr>';
    }
    if (els.lastScraped) {
      els.lastScraped.textContent = "—";
    }
  }

  function renderRaw(text) {
    lastRawText = text;
    if (els.rawBody) {
      els.rawBody.textContent = text;
    }
  }

  function renderRawError() {
    lastRawText = null;
    if (els.rawBody) {
      els.rawBody.textContent = "Unavailable";
    }
  }

  function loadMetrics() {
    // KPI cards / Request Breakdown: no backend summary endpoint yet.
    renderSummaryPlaceholder();

    // Raw Metrics panel: backed by the real /metrics endpoint.
    return getMetricsRaw().then(renderRaw).catch(renderRawError);
  }

  function setRefreshing(isRefreshing) {
    if (!els.refreshBtn || !els.refreshIcon) return;
    els.refreshBtn.disabled = isRefreshing;
    els.refreshBtn.setAttribute("aria-disabled", String(isRefreshing));
    els.refreshIcon.classList.toggle("is-spinning", isRefreshing);
  }

  // Runs loadMetrics() while guarding against overlapping refreshes
  // (manual click and auto-poll share this same guard/flag).
  function runLoad(showToastOnComplete) {
    if (isLoading) return Promise.resolve();
    isLoading = true;
    setRefreshing(true);
    return loadMetrics().then(function () {
      isLoading = false;
      setRefreshing(false);
      if (showToastOnComplete) {
        CP.showToast("Metrics refreshed");
      }
    });
  }

  function handleRefreshClick() {
    runLoad(true);
  }

  function handleCopyClick() {
    if (!lastRawText) return;
    CP.copyToClipboard(lastRawText)
      .then(function () {
        CP.showToast("Copied to clipboard");
      })
      .catch(function () {
        CP.showToast("Copy failed");
      });
  }

  document.addEventListener("DOMContentLoaded", function () {
    loadMetrics();

    if (els.refreshBtn) {
      els.refreshBtn.addEventListener("click", handleRefreshClick);
    }
    if (els.rawCopyBtn) {
      els.rawCopyBtn.addEventListener("click", handleCopyClick);
    }

    if (CFG.metricsPollIntervalMs) {
      setInterval(function () {
        runLoad(false);
      }, CFG.metricsPollIntervalMs);
    }
  });
})();