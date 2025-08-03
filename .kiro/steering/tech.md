# Technology Stack

## Core Technologies
- **Infrastructure as Code**: Pulumi with TypeScript runtime
- **Cloud Provider**: AWS (ap-south-1 region)
- **Language**: TypeScript with strict mode enabled
- **Package Manager**: Yarn
- **Node.js**: Target ES2020, CommonJS modules

## Key Dependencies
- `@pulumi/pulumi`: Core Pulumi SDK
- `@pulumi/aws`: AWS provider for Pulumi
- `typescript`: TypeScript compiler
- `@types/node`: Node.js type definitions

## Build System
- **Compiler**: TypeScript compiler (tsc)
- **Output Directory**: `./bin`
- **Build Command**: `yarn build` or `npm run build`
- **Deploy Command**: `yarn start` or `npm start` (runs `pulumi up`)

## Common Commands

### Development
```bash
# Install dependencies
yarn install

# Build TypeScript
yarn build

# Deploy infrastructure
yarn start
# or
pulumi up --stack dev

# Destroy infrastructure
pulumi destroy --stack dev
```

### Using the Helper Script
```bash
# Interactive deployment menu
./run.sh
# Options: 1=create, 2=destroy, 3=cancel
```

## Configuration
- **Pulumi State**: Stored in S3 bucket `eks-ecr-codepipeline-iac/`
- **Stack Name**: `dev` (configurable)
- **Config Passphrase**: Set via `PULUMI_CONFIG_PASSPHRASE` environment variable
- **AWS Region**: ap-south-1 (configured in config/config.ts)

## CI/CD Integration
- **Build Spec**: `buildspec.yml` for AWS CodeBuild
- **Docker Support**: Privileged mode enabled for container builds
- **Artifact Storage**: S3-based artifact store for pipeline