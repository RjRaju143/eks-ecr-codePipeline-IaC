export const config = {
    region: "ap-south-1",
    vpc: {
        cidrBlock: "10.0.0.0/16",
        name: "main-vpc",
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
            name: "main-igw",
        },
        natGateway: {
            name: "main-nat-gateway",
            eipName: "nat-gateway-eip",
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
    eks: {
        clusterName: "main-eks-cluster",
        version: "1.33",
        endpointConfig: {
            privateAccess: true,
            publicAccess: true,
            publicAccessCidrs: ["0.0.0.0/0"],
        },
        nodeGroup: {
            name: "main-node-group",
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
            name: "eks-node-group-sg",
            description: "Security group for EKS node groups",
        },
    },
    ecr: {
        repositoryName: "velocity",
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
    codebuild: {
        projectName: "velocity-build",
        description: "CodeBuild project for building and pushing Docker images to ECR",
        serviceRole: "codebuild-velocity-service-role",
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
        pipelineName: "velocity-pipeline",
        description: "CI/CD pipeline for building and deploying applications",
        serviceRole: "codepipeline-velocity-service-role",
        artifactStore: {
            bucketName: "velocity-pipeline-artifacts",
            type: "S3",
        },
        source: {
            stageName: "Source",
            actionName: "SourceAction",
            provider: "GitHub",
            owner: "RjRaju143", // Update this
            repo: "MarkDownRender", // Update this
            branch: "main",
            oauthToken: "github-token", // Update this or use AWS Secrets Manager
        },
        build: {
            stageName: "Build",
            actionName: "BuildAction",
            provider: "CodeBuild",
        },
    },
    tags: {
        project: "aws-vpc-infrastructure",
        environment: "dev",
    },
};
