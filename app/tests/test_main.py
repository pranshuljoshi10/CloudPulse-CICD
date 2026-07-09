"""
Unit tests for CloudPulse-CICD Flask microservice.
Executed by Azure DevOps Pipeline in the CI stage before Docker build.
"""

import sys
import os
import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from main import app  # noqa: E402


@pytest.fixture
def client():
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


class TestHealthEndpoint:
    def test_health_status_code(self, client):
        response = client.get("/health")
        assert response.status_code == 200

    def test_health_response_body(self, client):
        response = client.get("/health")
        data = response.get_json()
        assert data["status"] == "healthy"
        assert data["service"] == "cloudpulse-cicd"
        assert "uptime_seconds" in data


class TestVersionEndpoint:
    def test_version_status_code(self, client):
        response = client.get("/version")
        assert response.status_code == 200

    def test_version_response_body(self, client):
        response = client.get("/version")
        data = response.get_json()
        assert "version" in data


class TestMetricsEndpoint:
    def test_metrics_status_code(self, client):
        response = client.get("/metrics")
        assert response.status_code == 200

    def test_metrics_content_type(self, client):
        response = client.get("/metrics")
        assert "text/plain" in response.content_type


class TestIndexEndpoint:
    def test_index_status_code(self, client):
        response = client.get("/")
        assert response.status_code == 200

    def test_index_response_body(self, client):
        response = client.get("/api")
        data = response.get_json()
        assert "endpoints" in data
        assert "/health" in data["endpoints"]


class TestNotFound:
    def test_invalid_route_returns_404(self, client):
        response = client.get("/nonexistent-route")
        assert response.status_code == 404
