import * as aws from "@pulumi/aws";
import { config } from "../../config/config";
import { VpcOutputs } from "../vpc";

export interface EksOutputs {
    clusterName: any;
    clusterEndpoint: any;
    clusterArn: any;
    nodeGroupArn: any;
    clusterSecurityGroupId: any;
    nodeGroupSecurityGroupId: any;
}

export function createEks(vpc: VpcOutputs, codebuildRoleArn?: any, userArn?: any): EksOutputs {
    // EKS Cluster Service Role
    const eksClusterRole = new aws.iam.Role("eks-cluster-role", {
        assumeRolePolicy: JSON.stringify({
            Version: "2012-10-17",
            Statement: [{
                Action: "sts:AssumeRole",
                Effect: "Allow",
                Principal: {
                    Service: "eks.amazonaws.com"
                }
            }]
        }),
        tags: {
            Name: "eks-cluster-role",
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    new aws.iam.RolePolicyAttachment("eks-cluster-policy", {
        role: eksClusterRole.name,
        policyArn: "arn:aws:iam::aws:policy/AmazonEKSClusterPolicy",
    });

    // EKS Node Group Service Role
    const eksNodeGroupRole = new aws.iam.Role("eks-node-group-role", {
        assumeRolePolicy: JSON.stringify({
            Version: "2012-10-17",
            Statement: [{
                Action: "sts:AssumeRole",
                Effect: "Allow",
                Principal: {
                    Service: "ec2.amazonaws.com"
                }
            }]
        }),
        tags: {
            Name: "eks-node-group-role",
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    new aws.iam.RolePolicyAttachment("eks-worker-node-policy", {
        role: eksNodeGroupRole.name,
        policyArn: "arn:aws:iam::aws:policy/AmazonEKSWorkerNodePolicy",
    });

    new aws.iam.RolePolicyAttachment("eks-cni-policy", {
        role: eksNodeGroupRole.name,
        policyArn: "arn:aws:iam::aws:policy/AmazonEKS_CNI_Policy",
    });

    new aws.iam.RolePolicyAttachment("eks-container-registry-policy", {
        role: eksNodeGroupRole.name,
        policyArn: "arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryReadOnly",
    });

    // Security Group for EKS Node Groups
    const nodeGroupSecurityGroup = new aws.ec2.SecurityGroup("eks-node-group-sg", {
        name: config.eks.securityGroup.name,
        description: config.eks.securityGroup.description,
        vpcId: vpc.vpcId,
        
        ingress: [
            {
                fromPort: 0,
                toPort: 65535,
                protocol: "tcp",
                self: true,
            },
            {
                fromPort: 443,
                toPort: 443,
                protocol: "tcp",
                cidrBlocks: ["0.0.0.0/0"],
            },
        ],
        
        egress: [
            {
                fromPort: 0,
                toPort: 0,
                protocol: "-1",
                cidrBlocks: ["0.0.0.0/0"],
            },
        ],
        
        tags: {
            Name: config.eks.securityGroup.name,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    // EKS Cluster
    const eksCluster = new aws.eks.Cluster("main-eks-cluster", {
        name: config.eks.clusterName,
        version: config.eks.version,
        roleArn: eksClusterRole.arn,
        
        accessConfig: {
            authenticationMode: "API_AND_CONFIG_MAP",
        },
        
        vpcConfig: {
            subnetIds: [...vpc.privateSubnetIds, ...vpc.publicSubnetIds],
            endpointPrivateAccess: config.eks.endpointConfig.privateAccess,
            endpointPublicAccess: config.eks.endpointConfig.publicAccess,
            publicAccessCidrs: config.eks.endpointConfig.publicAccessCidrs,
        },
        
        tags: {
            Name: config.eks.clusterName,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    // EKS Node Group
    const eksNodeGroup = new aws.eks.NodeGroup("main-node-group", {
        clusterName: eksCluster.name,
        nodeGroupName: config.eks.nodeGroup.name,
        nodeRoleArn: eksNodeGroupRole.arn,
        subnetIds: vpc.privateSubnetIds,
        instanceTypes: config.eks.nodeGroup.instanceTypes,
        capacityType: config.eks.nodeGroup.capacityType,
        diskSize: config.eks.nodeGroup.diskSize,
        scalingConfig: {
            minSize: config.eks.nodeGroup.scalingConfig.minSize,
            maxSize: config.eks.nodeGroup.scalingConfig.maxSize,
            desiredSize: config.eks.nodeGroup.scalingConfig.desiredSize,
        },
        tags: {
            Name: config.eks.nodeGroup.name,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    }, {
        dependsOn: [eksCluster],
    });

    // Add CodeBuild role access to EKS cluster if provided
    if (codebuildRoleArn) {
        new aws.eks.AccessEntry("codebuild-access-entry", {
            clusterName: eksCluster.name,
            principalArn: codebuildRoleArn,
            type: "STANDARD",
            tags: {
                Name: "codebuild-access-entry",
                Project: config.tags.project,
                Environment: config.tags.environment,
            },
        });

        new aws.eks.AccessPolicyAssociation("codebuild-access-policy", {
            clusterName: eksCluster.name,
            principalArn: codebuildRoleArn,
            policyArn: "arn:aws:eks::aws:cluster-access-policy/AmazonEKSClusterAdminPolicy",
            accessScope: {
                type: "cluster",
            },
        });
    }

    // Add user access to EKS cluster if provided
    if (userArn) {
        new aws.eks.AccessEntry("user-access-entry", {
            clusterName: eksCluster.name,
            principalArn: userArn,
            type: "STANDARD",
            tags: {
                Name: "user-access-entry",
                Project: config.tags.project,
                Environment: config.tags.environment,
            },
        });

        new aws.eks.AccessPolicyAssociation("user-access-policy", {
            clusterName: eksCluster.name,
            principalArn: userArn,
            policyArn: "arn:aws:eks::aws:cluster-access-policy/AmazonEKSClusterAdminPolicy",
            accessScope: {
                type: "cluster",
            },
        });
    }

    return {
        clusterName: eksCluster.name,
        clusterEndpoint: eksCluster.endpoint,
        clusterArn: eksCluster.arn,
        nodeGroupArn: eksNodeGroup.arn,
        clusterSecurityGroupId: eksCluster.vpcConfig.clusterSecurityGroupId,
        nodeGroupSecurityGroupId: nodeGroupSecurityGroup.id,
    };
}
