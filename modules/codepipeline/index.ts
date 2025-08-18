import * as aws from "@pulumi/aws";
import { config } from "../../config/config";
import { CodebuildOutputs } from "../codebuild";

export interface CodepipelineOutputs {
    pipelineName: any;
    pipelineArn: any;
    serviceRoleArn: any;
    artifactBucketName: any;
}

export function createCodepipeline(codebuild: CodebuildOutputs): CodepipelineOutputs {
    // Get current AWS account ID
    // const current = aws.getCallerIdentity({});

    // S3 bucket for pipeline artifacts
    const artifactBucket = new aws.s3.Bucket("pipeline-artifacts-bucket", {
        bucket: config.codepipeline.artifactStore.bucketName,
        tags: {
            Name: config.codepipeline.artifactStore.bucketName,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    // Block public access to the S3 bucket
    const bucketPublicAccessBlock = new aws.s3.BucketPublicAccessBlock("pipeline-artifacts-pab", {
        bucket: artifactBucket.id,
        blockPublicAcls: true,
        blockPublicPolicy: true,
        ignorePublicAcls: true,
        restrictPublicBuckets: true,
    });

    // S3 bucket versioning
    const bucketVersioning = new aws.s3.BucketVersioningV2("pipeline-artifacts-versioning", {
        bucket: artifactBucket.id,
        versioningConfiguration: {
            status: "Enabled",
        },
    });

    // CodePipeline Service Role
    const codepipelineServiceRole = new aws.iam.Role("codepipeline-service-role", {
        name: config.codepipeline.serviceRole,
        assumeRolePolicy: JSON.stringify({
            Version: "2012-10-17",
            Statement: [{
                Action: "sts:AssumeRole",
                Effect: "Allow",
                Principal: {
                    Service: "codepipeline.amazonaws.com"
                }
            }]
        }),
        tags: {
            Name: config.codepipeline.serviceRole,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    // CodePipeline Service Role Policy
    const codepipelineServiceRolePolicy = new aws.iam.RolePolicy("codepipeline-service-role-policy", {
        role: codepipelineServiceRole.id,
        policy: artifactBucket.arn.apply(bucketArn => JSON.stringify({
            Version: "2012-10-17",
            Statement: [
                {
                    Effect: "Allow",
                    Action: [
                        "s3:GetBucketVersioning",
                        "s3:GetObject",
                        "s3:GetObjectVersion",
                        "s3:PutObject"
                    ],
                    Resource: [
                        bucketArn,
                        `${bucketArn}/*`
                    ]
                },
                {
                    Effect: "Allow",
                    Action: [
                        "codebuild:BatchGetBuilds",
                        "codebuild:StartBuild"
                    ],
                    Resource: "*"
                },
                {
                    Effect: "Allow",
                    Action: [
                        "logs:CreateLogGroup",
                        "logs:CreateLogStream",
                        "logs:PutLogEvents"
                    ],
                    Resource: `arn:aws:logs:${config.region}:*:*`
                },
                {
                    Effect: "Allow",
                    Action: [
                        "eks:DescribeCluster",
                        "eks:ListClusters"
                    ],
                    Resource: "*"
                }
            ]
        })),
    });

    // CodePipeline
    const codepipeline = new aws.codepipeline.Pipeline("codepipeline", {
        name: config.codepipeline.pipelineName,
        roleArn: codepipelineServiceRole.arn,
        
        artifactStores: [{
            location: artifactBucket.bucket,
            type: config.codepipeline.artifactStore.type,
        }],
        
        stages: [
            {
                name: config.codepipeline.source.stageName,
                actions: [{
                    name: config.codepipeline.source.actionName,
                    category: "Source",
                    owner: "ThirdParty",
                    provider: config.codepipeline.source.provider,
                    version: "1",
                    outputArtifacts: ["source_output"],
                    configuration: {
                        Owner: config.codepipeline.source.owner,
                        Repo: config.codepipeline.source.repo,
                        Branch: config.codepipeline.source.branch,
                        OAuthToken: config.codepipeline.source.oauthToken,
                    },
                }],
            },
            {
                name: config.codepipeline.build.stageName,
                actions: [{
                    name: config.codepipeline.build.actionName,
                    category: "Build",
                    owner: "AWS",
                    provider: config.codepipeline.build.provider,
                    version: "1",
                    inputArtifacts: ["source_output"],
                    outputArtifacts: ["build_output"],
                    configuration: {
                        ProjectName: codebuild.projectName,
                    },
                }],
            },
            {
                name: "Deploy",
                actions: [{
                    name: "DeployToEKS",
                    category: "Build",
                    owner: "AWS",
                    provider: "CodeBuild",
                    version: "1",
                    inputArtifacts: ["build_output"],
                    configuration: {
                        ProjectName: codebuild.deployProjectName,
                    },
                }],
            },
        ],
        
        tags: {
            Name: config.codepipeline.pipelineName,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    return {
        pipelineName: codepipeline.name,
        pipelineArn: codepipeline.arn,
        serviceRoleArn: codepipelineServiceRole.arn,
        artifactBucketName: artifactBucket.bucket,
    };
}
