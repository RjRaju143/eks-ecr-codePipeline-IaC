import dotenv from "dotenv"
dotenv.config()

const environment: string = process.env.ENVIRONMENT || "dev"

export const config = {
    region: "ap-south-1",
    vpc: {
        cidrBlock: "10.0.0.0/16",
        name: `${environment}-vpc`,
        enableDnsHostnames: true,
        enableDnsSupport: true,
    },
    subnets: {
        public: {
            subnet1: {
                cidrBlock: "10.0.1.0/24",
                name: "public-subnet-1",
            },
            subnet2: {
                cidrBlock: "10.0.2.0/24",
                name: "public-subnet-2",
            },
        },
        private: {
            subnet1: {
                cidrBlock: "10.0.3.0/24",
                name: "private-subnet-1",
            },
            subnet2: {
                cidrBlock: "10.0.4.0/24",
                name: "private-subnet-2",
            },
        },
    },
    gateways: {
        internetGateway: {
            name: `${environment}-igw`,
        },
        natGateway: {
            name: `${environment}-nat-gateway`,
            eipName: `${environment}-nat-gateway-eip`,
        },
    },
    routeTables: {
        public: {
            name: "public-route-table",
        },
        private: {
            name: "private-route-table",
        },
    },
    ecr: {
        repositoryName: `${environment}`,
        imageTagMutability: "MUTABLE",
        scanOnPush: true,
        lifecyclePolicy: {
            rules: [
                {
                    rulePriority: 1,
                    description: "Keep last 10 images",
                    selection: {
                        tagStatus: "untagged",
                        countType: "imageCountMoreThan",
                        countNumber: 10,
                    },
                    action: {
                        type: "expire",
                    },
                },
            ],
        },
    },
    eks: {
        clusterName: `${environment}-eks-cluster`,
        version: "1.33",
        endpointConfig: {
            privateAccess: true,
            publicAccess: true,
            publicAccessCidrs: ["0.0.0.0/0"],
        },
        nodeGroup: {
            name: `${environment}-node-group`,
            instanceTypes: ["c5a.xlarge"],
            scalingConfig: {
                minSize: 1,
                maxSize: 5,
                desiredSize: 1,
            },
            diskSize: 30,
            capacityType: "ON_DEMAND",
        },
        securityGroup: {
            name: `${environment}-eks-node-group-sg`,
            description: "Security group for EKS node groups",
        },
    },
    codebuild: {
        projectName: "MarkDownRender-build",
        description: "CodeBuild project for building and pushing Docker images to ECR",
        serviceRole: "codebuild-MarkDownRender-service-role",
        environment: {
            computeType: "BUILD_GENERAL1_MEDIUM",
            image: "aws/codebuild/amazonlinux2-x86_64-standard:4.0",
            type: "LINUX_CONTAINER",
            privilegedMode: true,
        },
        source: {
            type: "GITHUB",
            location: "https://github.com/RjRaju143/MarkDownRender.git", // Update this with your repo
            buildspec: "buildspec.yml",
        },
        artifacts: {
            type: "NO_ARTIFACTS",
        },
        timeoutInMinutes: 60,
    },
    codepipeline: {
        pipelineName: `${environment}-pipeline`,
        description: "CI/CD pipeline for building and deploying applications",
        serviceRole: `${environment}-codepipeline-service-role`,
        artifactStore: {
            bucketName: `${environment}-pipeline-artifacts-${environment}`,
            type: "S3",
        },
        source: {
            stageName: "Source",
            actionName: "SourceAction",
            provider: "GitHub",
            owner: "RjRaju143", // Update this
            repo: "MarkDownRender", // Update this
            branch: "main", // Update this
            oauthToken: process.env.GIT_OAUTH_TOKEN as string, // Update this
        },
        build: {
            stageName: "Build",
            actionName: "BuildAction",
            provider: "CodeBuild",
        },
        deploy: {
            stageName: "Deploy",
            actionName: "DeployToEKS",
            provider: "CodeBuild",
        },
    },
    tags: {
        project: "aws-vpc-infrastructure",
        environment: `${environment}`,
    },
};
