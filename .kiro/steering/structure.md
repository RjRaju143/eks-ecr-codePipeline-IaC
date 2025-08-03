# Project Structure

## Root Directory
```
velocity/
├── index.ts              # Main entry point - orchestrates all modules
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript configuration
├── Pulumi.yaml          # Pulumi project configuration
├── Pulumi.dev.yaml      # Dev stack configuration
├── buildspec.yml        # AWS CodeBuild specification
├── run.sh              # Helper script for stack operations
└── yarn.lock           # Dependency lock file
```

## Core Directories

### `/config`
- **Purpose**: Centralized configuration management
- **Key File**: `config.ts` - Contains all infrastructure configuration
- **Pattern**: Single config object exported with nested properties for each service

### `/modules`
- **Purpose**: Modular infrastructure components
- **Pattern**: Each module is a separate directory with an `index.ts` file
- **Current Modules**:
  - `vpc/` - VPC, subnets, gateways, route tables
  - `eks/` - EKS cluster and node groups
  - `ecr/` - Container registry
  - `codebuild/` - Build projects (commented out)
  - `codepipeline/` - CI/CD pipeline (commented out)

## Code Organization Patterns

### Module Structure
Each module follows this pattern:
```typescript
// Export interface for module outputs
export interface ModuleOutputs {
    resourceId: any;
    // ... other outputs
}

// Export main creation function
export function createModule(dependencies?): ModuleOutputs {
    // Resource creation logic
    return { resourceId, ... };
}
```

### Configuration Access
- All modules import config from `../../config/config`
- Configuration is hierarchically organized by service
- Consistent naming conventions for resources using config values

### Resource Naming
- Resources use descriptive names from configuration
- Consistent tagging with Project and Environment from config
- Follow AWS naming conventions and constraints

### Exports Pattern
- Main `index.ts` exports all resource outputs for external consumption
- Outputs are grouped by module (vpc, eks, ecr, etc.)
- Currently some modules are commented out for phased deployment

## Development Guidelines
- Keep modules independent and focused on single AWS service areas
- Use TypeScript interfaces for type safety on module outputs
- Import configuration centrally rather than hardcoding values
- Follow the established export pattern for consistency