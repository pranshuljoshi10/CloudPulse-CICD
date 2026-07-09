/**
 * CloudPulse-CICD — Health page behavior
 * Fetches live data from the real /health endpoint via CP.fetchJSON.
 */
(function () {
  "use strict";

  var CP = window.CloudPulse;
  var CFG = window.CLOUDPULSE_CONFIG;
  if (!CP || !CFG) return;

  var els = {
    overallDot: document.getElementById("health-overall-dot"),
    overallLabel: document.getElementById("health-overall-label"),
    lastChecked: document.getElementById("health-last-checked-value"),

    statusCard: document.getElementById("card-health-status"),
    statusValue: document.getElementById("card-health-status-value"),
    uptimeCard: document.getElementById("card-health-uptime"),
    uptimeValue: document.getElementById("card-health-uptime-value"),
    responseCard: document.getElementById("card-health-response"),
    responseValue: document.getElementById("card-health-response-value"),
    checksCard: document.getElementById("card-health-checks"),
    checksValue: document.getElementById("card-health-checks-value"),
    checksSub: document.getElementById("card-health-checks-sub"),

    checksList: document.getElementById("health-checks-list"),

    rawBody: document.getElementById("health-raw-body"),
    rawCopyBtn: document.getElementById("health-raw-copy-btn"),

    refreshBtn: document.getElementById("health-refresh-btn"),
    refreshIcon: document.getElementById("health-refresh-icon")
  };

  var lastFetchedData = null;
  var isLoading = false;

  function clearSkeleton(el) {
    if (el) el.classList.remove("skeleton");
  }

  function showCardError(cardEl, valueEl) {
    clearSkeleton(valueEl);
    if (!valueEl) return;
    valueEl.innerHTML = "";
    valueEl.className = "card__value";
    var wrap = document.createElement("div");
    wrap.className = "card__error";
    wrap.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4M12 17h.01"/><circle cx="12" cy="12" r="9"/></svg><span>Unavailable</span>';
    valueEl.parentElement.appendChild(wrap);
    valueEl.remove();
  }

  function getHealthData() {
    return CP.fetchJSON(CFG.endpoints.health);
  }

  function renderChecksList(checks) {
    if (!els.checksList) return;
    els.checksList.innerHTML = "";

    checks.forEach(function (check) {
      var meta = CP.statusMeta(check.status);

      var row = document.createElement("div");
      row.className = "kv-row";

      var label = document.createElement("span");
      label.className = "kv-row__label";
      label.textContent = check.name;

      var statusWrap = document.createElement("span");
      statusWrap.className = "kv-row__status";

      var dot = document.createElement("span");
      dot.className = "status-dot status-dot--" + meta.key;
      dot.setAttribute("aria-hidden", "true");

      var badge = document.createElement("span");
      badge.className = "badge badge--" + meta.key;
      badge.textContent = meta.label;

      statusWrap.appendChild(dot);
      statusWrap.appendChild(badge);

      row.appendChild(label);
      row.appendChild(statusWrap);
      els.checksList.appendChild(row);
    });
  }

  function renderRaw(data) {
    if (!els.rawBody) return;
    els.rawBody.textContent = JSON.stringify(data, null, 2);
  }

  function renderSuccess(data) {
    lastFetchedData = data;

    // Overall status (header strip)
    var overallMeta = CP.applyStatusVisual(els.overallDot, els.overallLabel, data.status);

    // System status card
    clearSkeleton(els.statusValue);
    els.statusValue.className = "card__value";
    els.statusValue.innerHTML =
      '<span class="status-dot status-dot--' + overallMeta.key + '"></span><span>' + overallMeta.label + "</span>";

    // Uptime card
    clearSkeleton(els.uptimeValue);
    els.uptimeValue.className = "card__value";
    els.uptimeValue.textContent = CP.formatDuration(data.uptime_seconds);

    // Response time card
    clearSkeleton(els.responseValue);
    els.responseValue.className = "card__value mono";
    els.responseValue.textContent =
      data.response_time_ms != null ? CP.formatNumber(data.response_time_ms) + " ms" : "—";

    // Dependency checks summary card
    var checks = data.checks || [];
    var total = checks.length;
    var healthyCount = checks.filter(function (c) {
      return CP.statusMeta(c.status).key === "success";
    }).length;
    var degradedCount = total - healthyCount;

    clearSkeleton(els.checksValue);
    els.checksValue.className = "card__value";
    els.checksValue.textContent = healthyCount + " / " + total;
    if (els.checksSub) {
      els.checksSub.textContent = degradedCount > 0
        ? degradedCount + " needs attention"
        : "All checks passing";
    }

    // Dependency check rows
    renderChecksList(checks);

    // Last checked timestamp
    if (els.lastChecked) {
      els.lastChecked.textContent = CP.formatRelativeTime(data.checked_at);
    }

    // Raw response panel
    renderRaw(data);
  }

  function renderError() {
    CP.applyStatusVisual(els.overallDot, els.overallLabel, "unreachable");
    showCardError(els.statusCard, els.statusValue);
    showCardError(els.uptimeCard, els.uptimeValue);
    showCardError(els.responseCard, els.responseValue);
    showCardError(els.checksCard, els.checksValue);
    if (els.checksList) {
      els.checksList.innerHTML = '<div class="kv-row"><span class="kv-row__label">Unable to load dependency checks</span></div>';
    }
    if (els.rawBody) {
      els.rawBody.textContent = "Unavailable";
    }
    if (els.lastChecked) {
      els.lastChecked.textContent = "—";
    }
  }

  function loadHealth() {
    return getHealthData()
      .then(renderSuccess)
      .catch(renderError);
  }

  function setRefreshing(isRefreshing) {
    if (!els.refreshBtn || !els.refreshIcon) return;
    els.refreshBtn.disabled = isRefreshing;
    els.refreshBtn.setAttribute("aria-disabled", String(isRefreshing));
    els.refreshIcon.classList.toggle("is-spinning", isRefreshing);
  }

  // Runs loadHealth() while guarding against overlapping refreshes (manual
  // click and auto-poll share this same guard/flag).
  function runLoad(showToastOnComplete) {
    if (isLoading) return Promise.resolve();
    isLoading = true;
    setRefreshing(true);
    return loadHealth().then(function () {
      isLoading = false;
      setRefreshing(false);
      if (showToastOnComplete) {
        CP.showToast("Health data refreshed");
      }
    });
  }

  function handleRefreshClick() {
    runLoad(true);
  }

  function handleCopyClick() {
    if (!lastFetchedData) return;
    CP.copyToClipboard(JSON.stringify(lastFetchedData, null, 2))
      .then(function () {
        CP.showToast("Copied to clipboard");
      })
      .catch(function () {
        CP.showToast("Copy failed");
      });
  }

  document.addEventListener("DOMContentLoaded", function () {
    loadHealth();

    if (els.refreshBtn) {
      els.refreshBtn.addEventListener("click", handleRefreshClick);
    }
    if (els.rawCopyBtn) {
      els.rawCopyBtn.addEventListener("click", handleCopyClick);
    }

    if (CFG.healthPollIntervalMs) {
      setInterval(function () {
        runLoad(false);
      }, CFG.healthPollIntervalMs);
    }
  });
})();