import * as aws from "@pulumi/aws";
import { config } from "../../config/config";
import { EcrOutputs } from "../ecr";

export interface CodebuildOutputs {
    projectName: any;
    projectArn: any;
    serviceRoleArn: any;
    deployProjectName: any;
}

export function createCodebuild(ecr: EcrOutputs): CodebuildOutputs {
    // Get current AWS account ID and region
    const current = aws.getCallerIdentity({});
    // const currentRegion = aws.getRegion({});

    // CodeBuild Service Role
    const codebuildServiceRole = new aws.iam.Role("codebuild-service-role", {
        name: config.codebuild.serviceRole,
        assumeRolePolicy: JSON.stringify({
            Version: "2012-10-17",
            Statement: [{
                Action: "sts:AssumeRole",
                Effect: "Allow",
                Principal: {
                    Service: "codebuild.amazonaws.com"
                }
            }]
        }),
        tags: {
            Name: config.codebuild.serviceRole,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    // CodeBuild Service Role Policy
    const codebuildServiceRolePolicy = new aws.iam.RolePolicy("codebuild-service-role-policy", {
        role: codebuildServiceRole.id,
        policy: JSON.stringify({
            Version: "2012-10-17",
            Statement: [
                {
                    Effect: "Allow",
                    Action: [
                        "logs:CreateLogGroup",
                        "logs:CreateLogStream",
                        "logs:PutLogEvents"
                    ],
                    Resource: [
                        `arn:aws:logs:${config.region}:*:log-group:/aws/codebuild/${config.codebuild.projectName}`,
                        `arn:aws:logs:${config.region}:*:log-group:/aws/codebuild/${config.codebuild.projectName}:*`,
                        `arn:aws:logs:${config.region}:*:log-group:/aws/codebuild/${config.codebuild.projectName}-deploy`,
                        `arn:aws:logs:${config.region}:*:log-group:/aws/codebuild/${config.codebuild.projectName}-deploy:*`
                    ]
                },
                {
                    Effect: "Allow",
                    Action: [
                        "ecr:BatchCheckLayerAvailability",
                        "ecr:GetDownloadUrlForLayer",
                        "ecr:BatchGetImage",
                        "ecr:GetAuthorizationToken",
                        "ecr:InitiateLayerUpload",
                        "ecr:UploadLayerPart",
                        "ecr:CompleteLayerUpload",
                        "ecr:PutImage"
                    ],
                    Resource: "*"
                },
                {
                    Effect: "Allow",
                    Action: [
                        "s3:GetObject",
                        "s3:GetObjectVersion",
                        "s3:PutObject"
                    ],
                    Resource: "*"
                },
                {
                    Effect: "Allow",
                    Action: [
                        "eks:DescribeCluster",
                        "eks:ListClusters",
                        "eks:DescribeNodegroup",
                        "eks:ListNodegroups",
                        "eks:AccessKubernetesApi"
                    ],
                    Resource: "*"
                },
                {
                    Effect: "Allow",
                    Action: [
                        "sts:AssumeRole"
                    ],
                    Resource: "*"
                }
            ]
        }),
    });

    // CodeBuild Project
    const codebuildProject = new aws.codebuild.Project("dev-codebuild", {
        name: config.codebuild.projectName,
        description: config.codebuild.description,
        serviceRole: codebuildServiceRole.arn,
        
        artifacts: {
            type: config.codebuild.artifacts.type,
        },
        
        environment: {
            computeType: config.codebuild.environment.computeType,
            image: config.codebuild.environment.image,
            type: config.codebuild.environment.type,
            privilegedMode: config.codebuild.environment.privilegedMode,
            
            environmentVariables: [
                {
                    name: "AWS_DEFAULT_REGION",
                    value: config.region,
                },
                {
                    name: "AWS_ACCOUNT_ID",
                    value: current.then(current => current.accountId),
                },
                {
                    name: "IMAGE_REPO_NAME",
                    value: ecr.repositoryName,
                },
                {
                    name: "IMAGE_TAG",
                    value: "latest",
                },
            ],
        },

        source: {
            type: config.codebuild.source.type,
            location: config.codebuild.source.location,
            buildspec: config.codebuild.source.buildspec,
        },
        
        // timeoutInMinutes: config.codebuild.timeoutInMinutes,
        
        tags: {
            Name: config.codebuild.projectName,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    // Deploy CodeBuild Project
    const deployProject = new aws.codebuild.Project("deploy-codebuild", {
        name: `${config.codebuild.projectName}-deploy`,
        description: "Deploy project for EKS deployment",
        serviceRole: codebuildServiceRole.arn,
        
        artifacts: {
            type: "CODEPIPELINE",
        },
        
        environment: {
            computeType: config.codebuild.environment.computeType,
            image: config.codebuild.environment.image,
            type: config.codebuild.environment.type,
            privilegedMode: true,
            
            environmentVariables: [
                {
                    name: "EKS_CLUSTER_NAME",
                    value: "dev-eks-cluster",
                },
                {
                    name: "AWS_DEFAULT_REGION",
                    value: config.region,
                },
            ],
        },

        source: {
            type: "CODEPIPELINE",
            buildspec: `version: 0.2
phases:
  install:
    runtime-versions:
      docker: 20
    commands:
      - curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
      - chmod +x ./kubectl
      - mv ./kubectl /usr/local/bin/kubectl
  pre_build:
    commands:
      - aws eks update-kubeconfig --region ap-south-1 --name dev-eks-cluster
      - COMMIT_HASH=$(echo $CODEBUILD_RESOLVED_SOURCE_VERSION | cut -c 1-7)
      - IMAGE_TAG=\${COMMIT_HASH:-latest}
      - REPOSITORY_URI=589445360720.dkr.ecr.ap-south-1.amazonaws.com/dev
  build:
    commands:
      - ls -la
      - find . -name "*.yaml" -o -name "*.yml"
      - echo "IMAGE_TAG is $IMAGE_TAG"
      - echo "REPOSITORY_URI is $REPOSITORY_URI"
      - cat kubernetes/deployment.yaml
      - aws eks update-kubeconfig --region ap-south-1 --name dev-eks-cluster
      - kubectl apply -f kubernetes/deployment.yaml --validate=false`,
        },
        
        tags: {
            Name: `${config.codebuild.projectName}-deploy`,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    return {
        projectName: codebuildProject.name,
        projectArn: codebuildProject.arn,
        serviceRoleArn: codebuildServiceRole.arn,
        deployProjectName: deployProject.name,
    };
}