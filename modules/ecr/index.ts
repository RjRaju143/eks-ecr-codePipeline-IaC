import * as aws from "@pulumi/aws";
import { config } from "../../config/config";

export interface EcrOutputs {
    repositoryUrl: any;
    repositoryArn: any;
    repositoryName: any;
    registryId: any;
}

export function createEcr(): EcrOutputs {
    // Create private ECR repository
    const ecrRepository = new aws.ecr.Repository("velocity-ecr", {
        name: config.ecr.repositoryName,
        imageTagMutability: config.ecr.imageTagMutability,
        
        imageScanningConfiguration: {
            scanOnPush: config.ecr.scanOnPush,
        },
        
        tags: {
            Name: config.ecr.repositoryName,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    // Create lifecycle policy to manage image retention
    const lifecyclePolicy = new aws.ecr.LifecyclePolicy("velocity-lifecycle-policy", {
        repository: ecrRepository.name,
        policy: JSON.stringify({
            rules: config.ecr.lifecyclePolicy.rules,
        }),
    });

    // Create repository policy for EKS access
    const repositoryPolicy = new aws.ecr.RepositoryPolicy("velocity-repo-policy", {
        repository: ecrRepository.name,
        policy: JSON.stringify({
            Version: "2012-10-17",
            Statement: [
                {
                    Sid: "AllowPull",
                    Effect: "Allow",
                    Principal: {
                        Service: "eks.amazonaws.com"
                    },
                    Action: [
                        "ecr:GetDownloadUrlForLayer",
                        "ecr:BatchGetImage",
                        "ecr:BatchCheckLayerAvailability"
                    ]
                }
            ]
        }),
    });

    return {
        repositoryUrl: ecrRepository.repositoryUrl,
        repositoryArn: ecrRepository.arn,
        repositoryName: ecrRepository.name,
        registryId: ecrRepository.registryId,
    };
}
