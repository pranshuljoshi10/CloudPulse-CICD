"""
CloudPulse-CICD Health Monitoring Microservice
Production-ready Flask application exposing health, metrics, and version endpoints.
"""

import os
import time
import logging
from flask import Flask, jsonify, render_template
from prometheus_client import Counter, generate_latest, CONTENT_TYPE_LATEST

# ---------------------------------------------------------------------------
# App Configuration
# ---------------------------------------------------------------------------
app = Flask(__name__)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger("cloudpulse")

APP_VERSION = os.getenv("APP_VERSION", "1.0.0")
START_TIME = time.time()

# ---------------------------------------------------------------------------
# Prometheus Metrics
# ---------------------------------------------------------------------------
REQUEST_COUNT = Counter(
    "cloudpulse_requests_total",
    "Total number of requests received",
    ["endpoint"]
)


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.route("/health", methods=["GET"])
def health():
    """Liveness/readiness probe endpoint used by App Service and smoke tests."""
    REQUEST_COUNT.labels(endpoint="/health").inc()
    uptime_seconds = round(time.time() - START_TIME, 2)
    return jsonify({
        "status": "healthy",
        "service": "cloudpulse-cicd",
        "uptime_seconds": uptime_seconds
    }), 200


@app.route("/version", methods=["GET"])
def version():
    """Returns current deployed application version."""
    REQUEST_COUNT.labels(endpoint="/version").inc()
    return jsonify({
        "version": APP_VERSION
    }), 200


@app.route("/metrics", methods=["GET"])
def metrics():
    """Exposes Prometheus-compatible metrics for Azure Monitor / App Insights scraping."""
    return generate_latest(), 200, {"Content-Type": CONTENT_TYPE_LATEST}


@app.route("/", methods=["GET"])
def index():
    """Root endpoint - renders the Home page UI."""
    return render_template("home.html", active_page="home")


@app.route("/api", methods=["GET"])
def api_info():
    """Basic service info (relocated from '/', which now serves the Home page UI)."""
    return jsonify({
        "message": "CloudPulse-CICD Health Monitoring Service",
        "version": APP_VERSION,
        "endpoints": ["/health", "/version", "/metrics"]
    }), 200


@app.route("/health-ui", methods=["GET"])
def health_ui():
    """Renders the Health page UI."""
    return render_template("health.html", active_page="health")


@app.route("/metrics-ui", methods=["GET"])
def metrics_ui():
    """Renders the Metrics page UI."""
    return render_template("metrics.html", active_page="metrics")


@app.route("/version-ui", methods=["GET"])
def version_ui():
    """Renders the Version page UI."""
    return render_template("version.html", active_page="version")


# ---------------------------------------------------------------------------
# Entry Point
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    logger.info(f"Starting CloudPulse-CICD service on port {port}")
    app.run(host="0.0.0.0", port=port)
