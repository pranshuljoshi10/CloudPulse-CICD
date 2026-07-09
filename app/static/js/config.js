/**
 * CloudPulse-CICD — Frontend configuration
 *
 * Endpoint paths match the real Flask backend routes, confirmed and wired
 * up in home.js, health.js, version.js (Step 4) and metrics.js (Step 5).
 *
 * There is no backend endpoint for a metrics summary, so no
 * `metricsSummary` entry is defined here — metrics.js renders graceful
 * placeholders for the KPI cards / Request Breakdown instead.
 */
window.CLOUDPULSE_CONFIG = {
  endpoints: {
    health: "/health",
    version: "/version",
    metrics: "/metrics"
  },
  // Polling interval for auto-refresh (Health page, per Blueprint v2 §3)
  healthPollIntervalMs: 20000,
  metricsPollIntervalMs: 20000
};