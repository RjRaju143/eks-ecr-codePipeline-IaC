import * as aws from "@pulumi/aws";
import { config } from "../../config/config";

export interface VpcOutputs {
    vpcId: any;
    publicSubnetIds: any[];
    privateSubnetIds: any[];
    internetGatewayId: any;
    natGatewayId: any;
}

export function createVpc(): VpcOutputs {
    const availabilityZones = aws.getAvailabilityZones({
        state: "available",
    });

    const vpc = new aws.ec2.Vpc("main-vpc", {
        cidrBlock: config.vpc.cidrBlock,
        enableDnsHostnames: config.vpc.enableDnsHostnames,
        enableDnsSupport: config.vpc.enableDnsSupport,
        tags: {
            Name: config.vpc.name,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    const internetGateway = new aws.ec2.InternetGateway("main-igw", {
        vpcId: vpc.id,
        tags: {
            Name: config.gateways.internetGateway.name,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    const publicSubnet1 = new aws.ec2.Subnet("public-subnet-1", {
        vpcId: vpc.id,
        cidrBlock: config.subnets.public.subnet1.cidrBlock,
        availabilityZone: availabilityZones.then(azs => azs.names[0]),
        mapPublicIpOnLaunch: true,
        tags: {
            Name: config.subnets.public.subnet1.name,
            Type: "Public",
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    const publicSubnet2 = new aws.ec2.Subnet("public-subnet-2", {
        vpcId: vpc.id,
        cidrBlock: config.subnets.public.subnet2.cidrBlock,
        availabilityZone: availabilityZones.then(azs => azs.names[1]),
        mapPublicIpOnLaunch: true,
        tags: {
            Name: config.subnets.public.subnet2.name,
            Type: "Public",
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    const privateSubnet1 = new aws.ec2.Subnet("private-subnet-1", {
        vpcId: vpc.id,
        cidrBlock: config.subnets.private.subnet1.cidrBlock,
        availabilityZone: availabilityZones.then(azs => azs.names[0]),
        tags: {
            Name: config.subnets.private.subnet1.name,
            Type: "Private",
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    const privateSubnet2 = new aws.ec2.Subnet("private-subnet-2", {
        vpcId: vpc.id,
        cidrBlock: config.subnets.private.subnet2.cidrBlock,
        availabilityZone: availabilityZones.then(azs => azs.names[1]),
        tags: {
            Name: config.subnets.private.subnet2.name,
            Type: "Private",
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    const eip = new aws.ec2.Eip("nat-eip", {
        domain: "vpc",
        tags: {
            Name: config.gateways.natGateway.eipName,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    const natGateway = new aws.ec2.NatGateway("main-nat-gateway", {
        allocationId: eip.id,
        subnetId: publicSubnet1.id,
        tags: {
            Name: config.gateways.natGateway.name,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    const publicRouteTable = new aws.ec2.RouteTable("public-route-table", {
        vpcId: vpc.id,
        tags: {
            Name: config.routeTables.public.name,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    const publicRoute = new aws.ec2.Route("public-route", {
        routeTableId: publicRouteTable.id,
        destinationCidrBlock: "0.0.0.0/0",
        gatewayId: internetGateway.id,
    });

    const publicRouteTableAssociation1 = new aws.ec2.RouteTableAssociation("public-rta-1", {
        subnetId: publicSubnet1.id,
        routeTableId: publicRouteTable.id,
    });

    const publicRouteTableAssociation2 = new aws.ec2.RouteTableAssociation("public-rta-2", {
        subnetId: publicSubnet2.id,
        routeTableId: publicRouteTable.id,
    });

    const privateRouteTable = new aws.ec2.RouteTable("private-route-table", {
        vpcId: vpc.id,
        tags: {
            Name: config.routeTables.private.name,
            Project: config.tags.project,
            Environment: config.tags.environment,
        },
    });

    const privateRoute = new aws.ec2.Route("private-route", {
        routeTableId: privateRouteTable.id,
        destinationCidrBlock: "0.0.0.0/0",
        natGatewayId: natGateway.id,
    });

    const privateRouteTableAssociation1 = new aws.ec2.RouteTableAssociation("private-rta-1", {
        subnetId: privateSubnet1.id,
        routeTableId: privateRouteTable.id,
    });

    const privateRouteTableAssociation2 = new aws.ec2.RouteTableAssociation("private-rta-2", {
        subnetId: privateSubnet2.id,
        routeTableId: privateRouteTable.id,
    });

    return {
        vpcId: vpc.id,
        publicSubnetIds: [publicSubnet1.id, publicSubnet2.id],
        privateSubnetIds: [privateSubnet1.id, privateSubnet2.id],
        internetGatewayId: internetGateway.id,
        natGatewayId: natGateway.id,
    };
}