# Why This Project Uses Azure DevOps Pipelines Instead of GitHub Actions

This folder path (`.github/workflows/`) exists only to document a deliberate
tooling decision — **no GitHub Actions workflows are used anywhere in this
project.** All CI/CD automation lives in `azure-pipelines.yml` at the
repository root, executed by **Azure DevOps Pipelines**.

## Reasoning

1. **Native Azure Integration**
   Azure DevOps Pipelines integrate natively with Azure Resource Manager
   through **Service Connections**, giving secure, first-class access to
   Azure Container Registry (ACR), Azure App Service, and Azure Key Vault
   without managing long-lived cloud credentials as repository secrets.

2. **Task-Based Ecosystem**
   Azure DevOps provides purpose-built tasks (`AzureCLI@2`, `Docker@2`,
   `AzureWebAppContainer@1`, `PublishTestResults@2`) that are maintained by
   Microsoft specifically for Azure workflows — reducing custom scripting
   and third-party action dependencies.

3. **Environments & Manual Approval Gates**
   Azure DevOps **Environments** provide built-in, auditable manual approval
   checks before production deployment — a core requirement of this
   project's blue-green (slot-swap) release strategy.

4. **Variable Groups & Azure Key Vault Linking**
   Azure DevOps **Library Variable Groups** can link directly to Azure Key
   Vault, centralizing secret management across multiple pipelines without
   duplicating secrets in repository settings.

5. **Enterprise CI/CD Alignment**
   Many organizations standardize on Azure Boards, Repos, and Pipelines
   together. Using Azure Pipelines keeps this project consistent with
   real-world enterprise Azure DevOps adoption patterns — which is the
   explicit scope of this task (CodeAlpha Task 1: CI/CD Pipeline using
   Azure).

## Where the Pipeline Actually Lives

```
CloudPulse-CICD/
└── azure-pipelines.yml   ← the real, single source of CI/CD truth
```

This `README.md` is kept only as an explanatory placeholder so contributors
coming from a GitHub-first background immediately understand why no
`.yml` workflow files exist under `.github/workflows/`.
