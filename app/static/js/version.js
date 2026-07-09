/**
 * CloudPulse-CICD — Version page behavior
 * Fetches live data from the real /version endpoint via CP.fetchJSON.
 */
(function () {
  "use strict";

  var CP = window.CloudPulse;
  var CFG = window.CLOUDPULSE_CONFIG;
  if (!CP || !CFG) return;

  var els = {
    lastChecked: document.getElementById("version-last-checked-value"),

    currentCard: document.getElementById("card-version-current"),
    currentValue: document.getElementById("card-version-current-value"),
    commitCard: document.getElementById("card-version-commit"),
    commitValue: document.getElementById("card-version-commit-value"),
    buildDateCard: document.getElementById("card-version-build-date"),
    buildDateValue: document.getElementById("card-version-build-date-value"),
    environmentCard: document.getElementById("card-version-environment"),
    environmentValue: document.getElementById("card-version-environment-value"),

    historyBody: document.getElementById("version-history-body"),

    rawBody: document.getElementById("version-raw-body"),
    rawCopyBtn: document.getElementById("version-raw-copy-btn"),

    refreshBtn: document.getElementById("version-refresh-btn"),
    refreshIcon: document.getElementById("version-refresh-icon")
  };

  var lastFetchedData = null;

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

  function formatBuildDate(isoString) {
    if (!isoString) return "—";
    var d = new Date(isoString);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  }

  function getVersionData() {
    return CP.fetchJSON(CFG.endpoints.version);
  }

  function renderHistory(history) {
    if (!els.historyBody) return;
    els.historyBody.innerHTML = "";

    history.forEach(function (release) {
      var meta = CP.statusMeta(release.status);

      var tr = document.createElement("tr");

      var versionTd = document.createElement("td");
      versionTd.className = "mono";
      versionTd.textContent = release.version;

      var commitTd = document.createElement("td");
      commitTd.className = "mono";
      commitTd.textContent = release.commit;

      var deployedTd = document.createElement("td");
      deployedTd.textContent = CP.formatRelativeTime(release.deployed_at);

      var statusTd = document.createElement("td");
      var badge = document.createElement("span");
      badge.className = "badge badge--" + meta.key;
      badge.textContent = meta.label;
      statusTd.appendChild(badge);

      tr.appendChild(versionTd);
      tr.appendChild(commitTd);
      tr.appendChild(deployedTd);
      tr.appendChild(statusTd);
      els.historyBody.appendChild(tr);
    });
  }

  function renderRaw(data) {
    if (!els.rawBody) return;
    els.rawBody.textContent = JSON.stringify(data, null, 2);
  }

  function renderSuccess(data) {
    lastFetchedData = data;

    clearSkeleton(els.currentValue);
    els.currentValue.className = "card__value mono";
    els.currentValue.textContent = data.version || "—";

    clearSkeleton(els.commitValue);
    els.commitValue.className = "card__value mono";
    els.commitValue.textContent = data.commit || "—";

    clearSkeleton(els.buildDateValue);
    els.buildDateValue.className = "card__value";
    els.buildDateValue.textContent = formatBuildDate(data.build_date);

    clearSkeleton(els.environmentValue);
    els.environmentValue.className = "card__value";
    els.environmentValue.textContent = data.environment || "—";

    if (els.lastChecked) {
      els.lastChecked.textContent = CP.formatRelativeTime(data.checked_at);
    }

    renderHistory(data.history || []);
    renderRaw(data);
  }

  function renderError() {
    showCardError(els.currentCard, els.currentValue);
    showCardError(els.commitCard, els.commitValue);
    showCardError(els.buildDateCard, els.buildDateValue);
    showCardError(els.environmentCard, els.environmentValue);
    if (els.historyBody) {
      els.historyBody.innerHTML = '<tr><td colspan="4">Unable to load deployment history</td></tr>';
    }
    if (els.rawBody) {
      els.rawBody.textContent = "Unavailable";
    }
    if (els.lastChecked) {
      els.lastChecked.textContent = "—";
    }
  }

  function loadVersion() {
    return getVersionData()
      .then(renderSuccess)
      .catch(renderError);
  }

  function setRefreshing(isRefreshing) {
    if (!els.refreshBtn || !els.refreshIcon) return;
    els.refreshBtn.disabled = isRefreshing;
    els.refreshBtn.setAttribute("aria-disabled", String(isRefreshing));
    els.refreshIcon.classList.toggle("is-spinning", isRefreshing);
  }

  function handleRefreshClick() {
    setRefreshing(true);
    loadVersion().then(function () {
      setRefreshing(false);
      CP.showToast("Version data refreshed");
    });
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
    loadVersion();

    if (els.refreshBtn) {
      els.refreshBtn.addEventListener("click", handleRefreshClick);
    }
    if (els.rawCopyBtn) {
      els.rawCopyBtn.addEventListener("click", handleCopyClick);
    }
  });
})();