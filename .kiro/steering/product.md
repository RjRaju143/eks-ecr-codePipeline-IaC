# Product Overview

Velocity is an AWS infrastructure-as-code project that provisions a complete CI/CD pipeline infrastructure using Pulumi. The project creates:

- **VPC Infrastructure**: Multi-AZ VPC with public/private subnets, NAT gateways, and internet gateways
- **EKS Cluster**: Kubernetes cluster with managed node groups for container orchestration
- **ECR Repository**: Container registry for storing Docker images
- **CI/CD Pipeline**: CodeBuild and CodePipeline integration for automated builds and deployments

The infrastructure is designed to support containerized applications with automated build, test, and deployment workflows in AWS.

## Key Features
- Multi-environment support (currently configured for dev)
- Modular architecture for easy component management
- Automated Docker image builds and ECR pushes
- EKS cluster with configurable scaling
- Infrastructure versioning and state management via Pulumi