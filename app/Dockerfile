# ---------------------------------------------------------------------------
# CloudPulse-CICD - Production Dockerfile
# Multi-stage build for minimal, secure, production-ready image
# ---------------------------------------------------------------------------

# ---------- Stage 1: Builder ----------
FROM python:3.12-slim AS builder

WORKDIR /build

# Prevent Python from writing .pyc files and buffering stdout
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

# Install build dependencies only in this stage
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

# Install dependencies into an isolated prefix for copying into final stage
RUN pip install --user --no-cache-dir -r requirements.txt


# ---------- Stage 2: Final Runtime Image ----------
FROM python:3.12-slim AS runtime

LABEL maintainer="CloudPulse-CICD Team" \
      description="Health Monitoring Microservice - Production Image" \
      version="1.0.0"

# Create non-root user for security best practices
RUN groupadd --system appgroup && \
    useradd --system --gid appgroup --no-create-home appuser

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/home/appuser/.local/bin:${PATH}" \
    PORT=8000 \
    APP_VERSION=1.0.0

# Install curl only for healthcheck, then clean up apt cache
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy installed packages from builder stage
COPY --from=builder /root/.local /home/appuser/.local

# Copy application source code
COPY main.py .

# Set ownership to non-root user
RUN chown -R appuser:appgroup /app /home/appuser/.local

USER appuser

EXPOSE 8000

# Container-level healthcheck hitting the Flask /health endpoint
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:${PORT}/health || exit 1

# Run with Gunicorn - production WSGI server
# 2 workers, 4 threads each - tuned for lightweight monitoring service
CMD ["sh", "-c", "gunicorn --bind 0.0.0.0:${PORT} --workers 2 --threads 4 --timeout 60 --access-logfile - --error-logfile - main:app"]
