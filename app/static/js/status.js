/**
 * CloudPulse-CICD — Shared utilities
 * Used by every page (home.js, health.js, metrics.js, version.js) to avoid
 * duplicating fetch/formatting/error-handling logic. No visual decisions
 * are made here — only behavior and data formatting.
 */
window.CloudPulse = (function () {
  "use strict";

  var STATUS_META = {
    operational: { key: "success", label: "Operational" },
    healthy: { key: "success", label: "Operational" },
    degraded: { key: "warning", label: "Degraded" },
    warning: { key: "warning", label: "Degraded" },
    down: { key: "error", label: "Down" },
    error: { key: "error", label: "Down" },
    unreachable: { key: "error", label: "Unreachable" },
    unknown: { key: "info", label: "Checking..." }
  };

  function statusMeta(rawStatus) {
    var normalized = (rawStatus || "unknown").toString().toLowerCase();
    return STATUS_META[normalized] || STATUS_META.unknown;
  }

  /** fetch with timeout, returns parsed JSON or throws */
  function fetchJSON(url, timeoutMs) {
    timeoutMs = timeoutMs || 8000;
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, timeoutMs);

    return fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } })
      .then(function (res) {
        clearTimeout(timer);
        if (!res.ok) {
          throw new Error("Request failed with status " + res.status);
        }
        return res.json();
      })
      .catch(function (err) {
        clearTimeout(timer);
        throw err;
      });
  }

  /** fetch raw text (used for raw Prometheus output) */
  function fetchText(url, timeoutMs) {
    timeoutMs = timeoutMs || 8000;
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, timeoutMs);

    return fetch(url, { signal: controller.signal })
      .then(function (res) {
        clearTimeout(timer);
        if (!res.ok) throw new Error("Request failed with status " + res.status);
        return res.text();
      })
      .catch(function (err) {
        clearTimeout(timer);
        throw err;
      });
  }

  function formatRelativeTime(isoString) {
    if (!isoString) return "just now";
    var then = new Date(isoString).getTime();
    if (isNaN(then)) return "just now";
    var seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
    if (seconds < 5) return "just now";
    if (seconds < 60) return seconds + "s ago";
    var minutes = Math.round(seconds / 60);
    if (minutes < 60) return minutes + "m ago";
    var hours = Math.round(minutes / 60);
    if (hours < 24) return hours + "h ago";
    var days = Math.round(hours / 24);
    return days + "d ago";
  }

  function formatDuration(totalSeconds) {
    if (totalSeconds == null || isNaN(totalSeconds)) return "—";
    var s = Math.floor(totalSeconds);
    var days = Math.floor(s / 86400); s -= days * 86400;
    var hours = Math.floor(s / 3600); s -= hours * 3600;
    var minutes = Math.floor(s / 60);
    var parts = [];
    if (days) parts.push(days + "d");
    if (hours || days) parts.push(hours + "h");
    parts.push(minutes + "m");
    return parts.join(" ");
  }

  function formatNumber(n) {
    if (n == null || isNaN(n)) return "—";
    return Number(n).toLocaleString("en-US");
  }

  /** Applies status color/label classes to a status-dot + status-label pair */
  function applyStatusVisual(dotEl, labelEl, rawStatus) {
    var meta = statusMeta(rawStatus);
    if (dotEl) {
      dotEl.className = "status-dot " + (labelEl ? "status-dot--lg " : "") + "status-dot--" + meta.key;
      dotEl.setAttribute("aria-label", meta.label);
    }
    if (labelEl) {
      labelEl.textContent = meta.label.toUpperCase();
      labelEl.className = "status-label status-label--" + meta.key;
    }
    return meta;
  }

  function showToast(message, durationMs) {
    var toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      toast.classList.remove("is-visible");
    }, durationMs || 1800);
  }

  /** Copies text to clipboard, falls back gracefully if unavailable */
  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return Promise.reject(new Error("Clipboard API unavailable"));
  }

  /** Header: sticky shadow on scroll + live status dot, shared across every page */
  function initHeader() {
    var header = document.getElementById("site-header");
    if (header) {
      var onScroll = function () {
        header.classList.toggle("is-scrolled", window.scrollY > 8);
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }

    var headerDot = document.getElementById("header-status-dot");
    if (headerDot && window.CLOUDPULSE_CONFIG) {
      fetchJSON(window.CLOUDPULSE_CONFIG.endpoints.health)
        .then(function (data) {
          var meta = applyStatusVisual(headerDot, null, data.status);
          headerDot.setAttribute("aria-label", "System status: " + meta.label);
        })
        .catch(function () {
          applyStatusVisual(headerDot, null, "unreachable");
          headerDot.setAttribute("aria-label", "System status: unreachable");
        });
    }
  }

  document.addEventListener("DOMContentLoaded", initHeader);

  return {
    fetchJSON: fetchJSON,
    fetchText: fetchText,
    formatRelativeTime: formatRelativeTime,
    formatDuration: formatDuration,
    formatNumber: formatNumber,
    applyStatusVisual: applyStatusVisual,
    statusMeta: statusMeta,
    showToast: showToast,
    copyToClipboard: copyToClipboard
  };
})();
