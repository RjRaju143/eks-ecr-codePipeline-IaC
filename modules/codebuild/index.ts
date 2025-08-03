import * as aws from "@pulumi/aws";
import { config } from "../../config/config";
import { EcrOutputs } from "../ecr";

export interface CodebuildOutputs {
    projectName: any;
    projectArn: any;
    serviceRoleArn: any;
}

export function createCodebuild(ecr: EcrOutputs): CodebuildOutputs {
    // Get current AWS account ID and region
    const current = aws.getCallerIdentity({});
    const currentRegion = aws.getRegion({});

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
                        `arn:aws:logs:${config.region}:*:log-group:/aws/codebuild/${config.codebuild.projectName}:*`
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
                }
            ]
        }),
    });

    // CodeBuild Project
    const codebuildProject = new aws.codebuild.Project("velocity-codebuild", {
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

    return {
        projectName: codebuildProject.name,
        projectArn: codebuildProject.arn,
        serviceRoleArn: codebuildServiceRole.arn,
    };
}