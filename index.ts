import * as aws from "@pulumi/aws";
import { createVpc } from "./modules/vpc";
import { createEks } from "./modules/eks";
import { createEcr } from "./modules/ecr";
import { createCodebuild } from "./modules/codebuild";
import { createCodepipeline } from "./modules/codepipeline";

const current = aws.getCallerIdentity({});
const vpc = createVpc();
const ecr = createEcr();
const codebuild = createCodebuild(ecr);
const eks = createEks(vpc, codebuild.serviceRoleArn, current.then(c => c.arn));
const codepipeline = createCodepipeline(codebuild);

export const vpcId = vpc.vpcId;
export const publicSubnetIds = vpc.publicSubnetIds;
export const privateSubnetIds = vpc.privateSubnetIds;
export const internetGatewayId = vpc.internetGatewayId;
export const natGatewayId = vpc.natGatewayId;

export const eksClusterName = eks.clusterName;
export const eksClusterEndpoint = eks.clusterEndpoint;
export const eksClusterArn = eks.clusterArn;
export const eksNodeGroupArn = eks.nodeGroupArn;
export const eksClusterSecurityGroupId = eks.clusterSecurityGroupId;
export const eksNodeGroupSecurityGroupId = eks.nodeGroupSecurityGroupId;

export const ecrRepositoryUrl = ecr.repositoryUrl;
export const ecrRepositoryArn = ecr.repositoryArn;
export const ecrRepositoryName = ecr.repositoryName;
export const ecrRegistryId = ecr.registryId;

export const codebuildProjectName = codebuild.projectName;
export const codebuildProjectArn = codebuild.projectArn;
export const codebuildServiceRoleArn = codebuild.serviceRoleArn;

export const codepipelineName = codepipeline.pipelineName;
export const codepipelineArn = codepipeline.pipelineArn;
export const codepipelineServiceRoleArn = codepipeline.serviceRoleArn;
export const codepipelineArtifactBucketName = codepipeline.artifactBucketName;
