# CloudPulse-CICD

### Azure DevOps CI/CD Pipeline for a Containerized Health-Monitoring Microservice

![Azure](https://img.shields.io/badge/Azure-DevOps-0078D7?logo=azuredevops&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?logo=docker&logoColor=white)
![Terraform](https://img.shields.io/badge/IaC-Terraform-7B42BC?logo=terraform&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-Microservice-000000?logo=flask&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)
![Build](https://img.shields.io/badge/Build-Passing-brightgreen)

---

## Project Description

**CloudPulse-CICD** is a production-grade DevOps reference project demonstrating a complete, automated CI/CD pipeline on Microsoft Azure. It packages a lightweight Flask health-monitoring microservice into a Docker container, provisions all required Azure infrastructure via Terraform, and deploys it through Azure DevOps Pipelines using a zero-downtime **blue-green (slot-swap)** release strategy — with automated testing, security-conscious secret handling, smoke testing, and a manual production approval gate.

Built for **CodeAlpha DevOps Internship – Task 1 (CI/CD Pipeline using Azure)**.

---

## Features

- ✅ Fully automated 7-stage Azure DevOps pipeline
- ✅ Dockerized Flask microservice with `/health`, `/version`, `/metrics` endpoints
- ✅ Infrastructure as Code with Terraform (ACR, App Service, Key Vault, App Insights)
- ✅ Zero-downtime deployments via App Service deployment slots
- ✅ Automated smoke testing before and after production release
- ✅ Manual approval gate before production promotion
- ✅ Secrets managed through Azure Key Vault (no hardcoded credentials)
- ✅ Application monitoring via Azure Application Insights
- ✅ Multi-stage, minimal-footprint Docker image with non-root user

---

## Architecture Diagram

```mermaid
flowchart TD
    A[Developer Push to main] --> B[Azure DevOps Pipeline Triggered]
    B --> C[Stage 1: Build & Test]
    C --> D[Stage 2: Build & Push Docker Image to ACR]
    D --> E[Stage 3: Deploy to Staging Slot]
    E --> F[Stage 4: Smoke Test Staging]
    F --> G[Stage 5: Manual Approval]
    G --> H[Stage 6: Production Slot Swap]
    H --> I[Stage 7: Verify Production]
    I --> J[Azure Application Insights Monitoring]

    subgraph Azure Infrastructure - Terraform
        K[Resource Group]
        L[Azure Container Registry]
        M[App Service Plan]
        N[App Service + Staging Slot]
        O[Key Vault]
        P[Application Insights]
    end

    D -.pushes image.-> L
    E -.deploys to.-> N
    H -.swaps.-> N
    N -.reads secrets.-> O
    N -.sends telemetry.-> P
```

---

## Folder Structure

```
CloudPulse-CICD/
├── .github/
│   └── workflows/
│       └── README.md
├── app/
│   ├── main.py
│   ├── requirements.txt
│   ├── tests/
│   │   └── test_main.py
│   └── Dockerfile
├── infra/
│   ├── main.tf
│   ├── variables.tf
│   ├── outputs.tf
│   ├── provider.tf
│   └── terraform.tfvars.example
├── scripts/
│   ├── smoke_test.sh
│   └── deploy_slot_swap.sh
├── azure-pipelines.yml
├── docker-compose.yml
├── .dockerignore
├── .gitignore
├── README.md
└── LICENSE
```

---

## Technology Stack

| Category | Technology |
|---|---|
| Application | Python 3.12, Flask, Gunicorn |
| Containerization | Docker (multi-stage build) |
| CI/CD | Azure DevOps Pipelines |
| Infrastructure as Code | Terraform (AzureRM provider) |
| Container Registry | Azure Container Registry (ACR) |
| Hosting | Azure App Service (Linux, Containers) |
| Secrets Management | Azure Key Vault |
| Monitoring | Azure Application Insights |
| Testing | Pytest, custom Bash smoke tests |

---

## Prerequisites

- Azure subscription with Contributor access
- Azure CLI installed and authenticated (`az login`)
- Terraform >= 1.7.0
- Docker Desktop / Docker Engine
- Python 3.12
- Azure DevOps organization + project
- Service connections configured in Azure DevOps (ARM + ACR)

---

## Local Setup

```bash
# Clone the repository
git clone https://github.com/<your-username>/CloudPulse-CICD.git
cd CloudPulse-CICD

# Create virtual environment
python -m venv venv
source venv/bin/activate    # Windows: venv\Scripts\activate

# Install dependencies
pip install -r app/requirements.txt

# Run locally
cd app
python main.py

# Run tests
python -m pytest tests/
```

---

## Docker Commands

```bash
# Build image
docker build -t cloudpulse:local ./app

# Run container
docker run -d -p 8000:8000 --name cloudpulse-local cloudpulse:local

# Run via Docker Compose
docker-compose up --build

# Check health
curl http://localhost:8000/health

# Stop container
docker-compose down
```

---

## Terraform Commands

```bash
cd infra

# Copy example variables
cp terraform.tfvars.example terraform.tfvars

# Initialize
terraform init

# Validate
terraform validate

# Plan
terraform plan -var-file="terraform.tfvars"

# Apply
terraform apply -var-file="terraform.tfvars"

# Destroy (cleanup)
terraform destroy -var-file="terraform.tfvars"
```

---

## Azure DevOps Pipeline Flow

1. **Build & Test** – checkout, install Python, install deps, run unit tests, publish results
2. **Build & Push Image** – Docker build, tag with Build ID, push to ACR
3. **Deploy to Staging Slot** – deploy container to App Service staging slot
4. **Smoke Test** – validate `/health` on staging
5. **Manual Approval** – human gate before production
6. **Production Slot Swap** – Azure CLI slot swap (staging → production)
7. **Verify Production** – post-swap health validation

---

## Azure Resources Used

| Resource | Purpose |
|---|---|
| Resource Group (`cloudpulse-rg`) | Logical container for all resources |
| Container Registry (`cloudpulseacr`) | Stores Docker images |
| App Service Plan (`cloudpulse-asp`) | Linux compute tier |
| App Service (`cloudpulse-webapp`) | Hosts the containerized app |
| Staging Slot | Blue-green deployment target |
| Key Vault | Secure secret storage |
| Application Insights | Monitoring & telemetry |

---

## Deployment Steps

1. Provision infrastructure with Terraform (`terraform apply`)
2. Configure Azure DevOps service connections and variable group `cloudpulse-vg`
3. Create environments `cloudpulse-staging` and `cloudpulse-production-approval` with approval checks
4. Push code to `main` branch
5. Pipeline runs automatically through all 7 stages
6. Approve production release when prompted
7. Verify production URL: `https://cloudpulse-webapp.azurewebsites.net/health`

---

## CI/CD Workflow

Every push to `main` triggers the full pipeline — test, build, containerize, deploy to staging, smoke-test, gate on approval, swap to production, and verify. No manual deployment steps are required beyond the approval click.

---

## Smoke Testing

`scripts/smoke_test.sh` polls the `/health` endpoint with retry/backoff logic and fails the pipeline stage if the service doesn't respond healthy within the configured retry window — run both against staging (Stage 4) and production (Stage 7).

---

## Monitoring

Azure Application Insights is wired into the App Service via `APPLICATIONINSIGHTS_CONNECTION_STRING`, capturing request telemetry, failures, and live metrics. The `/metrics` endpoint additionally exposes Prometheus-format counters for custom dashboards.

---

## Screenshots

> Add screenshots to a `/docs/screenshots` folder and reference them below.

- [ ] GitHub Repository
- [ ] Azure DevOps Pipeline Success
- [ ] Azure Container Registry
- [ ] Azure App Service
- [ ] Staging Slot
- [ ] Health Endpoint Response
- [ ] Docker Image (local build)
- [ ] Terraform Apply Output
- [ ] Application Insights Dashboard
- [ ] Key Vault Secrets

---

## Future Improvements

- Add Azure Monitor alert rules with auto-remediation
- Migrate ACR authentication to Managed Identity (remove admin credentials)
- Add multi-environment support (dev/staging/prod Terraform workspaces)
- Integrate SAST/container scanning (Trivy) as a pipeline stage
- Add canary deployment strategy as an alternative to slot swap

---

## Troubleshooting

| Issue | Resolution |
|---|---|
| `terraform apply` fails on Key Vault name | Name must be globally unique; change `key_vault_name` variable |
| Pipeline fails at Docker@2 push | Verify ACR service connection permissions |
| Health check fails post-deploy | Check `WEBSITES_PORT` app setting matches container port 8000 |
| Slot swap fails | Confirm staging slot is in "Running" state before swap |

---

## Conclusion

CloudPulse-CICD demonstrates an end-to-end, production-style CI/CD implementation on Azure — combining Infrastructure as Code, containerization, automated testing, secure secret management, and zero-downtime deployment patterns into a single cohesive, GitHub-ready project.
