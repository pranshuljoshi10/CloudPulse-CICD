/**
 * CloudPulse-CICD — Theme toggle
 * Behavior only: persists light/dark preference to localStorage.
 * Visual values (colors) live entirely in tokens.css — this file never sets colors directly.
 */
(function () {
  var STORAGE_KEY = "cloudpulse-theme";
  var toggleBtn = document.getElementById("theme-toggle");
  if (!toggleBtn) return;

  var sunIcon = toggleBtn.querySelector(".theme-icon-sun");
  var moonIcon = toggleBtn.querySelector(".theme-icon-moon");

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") || "light";
  }

  function syncIcon() {
    var isDark = currentTheme() === "dark";
    sunIcon.hidden = isDark;
    moonIcon.hidden = !isDark;
    toggleBtn.setAttribute("aria-pressed", String(isDark));
  }

  toggleBtn.addEventListener("click", function () {
    var next = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch (e) { /* localStorage unavailable — theme still applies for this session */ }
    syncIcon();
  });

  syncIcon();
})();
