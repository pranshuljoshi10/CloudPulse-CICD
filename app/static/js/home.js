/**
 * CloudPulse-CICD — Home page behavior
 * Populates the 4 live status cards + identity strip status from /health and /version.
 * Architecture / Tech Stack / SDLC sections are static content (no fetch dependency),
 * per Mockup v1: "renders immediately, no fetch dependency."
 */
(function () {
  "use strict";

  var CP = window.CloudPulse;
  var CFG = window.CLOUDPULSE_CONFIG;
  if (!CP || !CFG) return;

  var els = {
    homeDot: document.getElementById("home-status-dot"),
    homeLabel: document.getElementById("home-status-label"),
    statusValue: document.getElementById("card-status-value"),
    statusCard: document.getElementById("card-status"),
    uptimeValue: document.getElementById("card-uptime-value"),
    uptimeCard: document.getElementById("card-uptime"),
    versionValue: document.getElementById("card-version-value"),
    versionCard: document.getElementById("card-version"),
    envValue: document.getElementById("card-environment-value"),
    envSub: document.getElementById("card-environment-sub"),
    envCard: document.getElementById("card-environment")
  };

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

  function loadHealth() {
    return CP.fetchJSON(CFG.endpoints.health)
      .then(function (data) {
        var meta = CP.applyStatusVisual(els.homeDot, els.homeLabel, data.status);

        clearSkeleton(els.statusValue);
        els.statusValue.className = "card__value";
        els.statusValue.innerHTML =
          '<span class="status-dot status-dot--' + meta.key + '"></span><span>' + meta.label + "</span>";

        clearSkeleton(els.uptimeValue);
        els.uptimeValue.className = "card__value";
        els.uptimeValue.textContent = CP.formatDuration(data.uptime_seconds);
      })
      .catch(function () {
        CP.applyStatusVisual(els.homeDot, els.homeLabel, "unreachable");
        showCardError(els.statusCard, els.statusValue);
        showCardError(els.uptimeCard, els.uptimeValue);
      });
  }

  function loadVersion() {
    return CP.fetchJSON(CFG.endpoints.version)
      .then(function (data) {
        clearSkeleton(els.versionValue);
        els.versionValue.className = "card__value mono";
        els.versionValue.textContent = data.version || "—";

        clearSkeleton(els.envValue);
        els.envValue.className = "card__value";
        els.envValue.textContent = data.environment || "—";
        if (els.envSub) {
          els.envSub.textContent = "Azure App Service";
        }
      })
      .catch(function () {
        showCardError(els.versionCard, els.versionValue);
        showCardError(els.envCard, els.envValue);
      });
  }

  document.addEventListener("DOMContentLoaded", function () {
    loadHealth();
    loadVersion();
  });
})();
