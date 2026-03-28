import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface NetworkStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class NetworkStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: NetworkStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);
    const net = config.network;

    // VPC
    const vpc = new ec2.CfnVPC(this, 'Vpc', {
      cidrBlock: net.vpcCidrBlock,
      instanceTenancy: 'default',
      enableDnsSupport: true,
      enableDnsHostnames: true,
      tags: [
        { key: 'Name', value: n.vpcName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Public Subnets
    const publicSubnet1a = new ec2.CfnSubnet(this, 'SubnetPublic1a', {
      vpcId: vpc.ref,
      cidrBlock: net.publicSubnet1aCidr,
      availabilityZone: `${config.region}a`,
      mapPublicIpOnLaunch: true,
      tags: [
        { key: 'Name', value: n.publicSubnet1aName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    const publicSubnet1d = new ec2.CfnSubnet(this, 'SubnetPublic1d', {
      vpcId: vpc.ref,
      cidrBlock: net.publicSubnet1dCidr,
      availabilityZone: `${config.region}d`,
      mapPublicIpOnLaunch: true,
      tags: [
        { key: 'Name', value: n.publicSubnet1dName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Private Subnets
    const privateSubnet1a = new ec2.CfnSubnet(this, 'SubnetPrivate1a', {
      vpcId: vpc.ref,
      cidrBlock: net.privateSubnet1aCidr,
      availabilityZone: `${config.region}a`,
      mapPublicIpOnLaunch: false,
      tags: [
        { key: 'Name', value: n.privateSubnet1aName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    const privateSubnet1d = new ec2.CfnSubnet(this, 'SubnetPrivate1d', {
      vpcId: vpc.ref,
      cidrBlock: net.privateSubnet1dCidr,
      availabilityZone: `${config.region}d`,
      mapPublicIpOnLaunch: false,
      tags: [
        { key: 'Name', value: n.privateSubnet1dName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Internet Gateway
    const igw = new ec2.CfnInternetGateway(this, 'InternetGateway', {
      tags: [
        { key: 'Name', value: n.igwName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    const igwAttachment = new ec2.CfnVPCGatewayAttachment(this, 'IgwAttachment', {
      vpcId: vpc.ref,
      internetGatewayId: igw.ref,
    });

    // Public Route Tables (per AZ)
    const publicRt1a = new ec2.CfnRouteTable(this, 'RouteTablePublic1a', {
      vpcId: vpc.ref,
      tags: [
        { key: 'Name', value: n.publicRouteTable1aName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    const publicRoute1a = new ec2.CfnRoute(this, 'RoutePublicIgw1a', {
      routeTableId: publicRt1a.ref,
      destinationCidrBlock: '0.0.0.0/0',
      gatewayId: igw.ref,
    });
    publicRoute1a.addDependency(igwAttachment);

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPublic1a', {
      subnetId: publicSubnet1a.ref,
      routeTableId: publicRt1a.ref,
    });

    const publicRt1d = new ec2.CfnRouteTable(this, 'RouteTablePublic1d', {
      vpcId: vpc.ref,
      tags: [
        { key: 'Name', value: n.publicRouteTable1dName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    const publicRoute1d = new ec2.CfnRoute(this, 'RoutePublicIgw1d', {
      routeTableId: publicRt1d.ref,
      destinationCidrBlock: '0.0.0.0/0',
      gatewayId: igw.ref,
    });
    publicRoute1d.addDependency(igwAttachment);

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPublic1d', {
      subnetId: publicSubnet1d.ref,
      routeTableId: publicRt1d.ref,
    });

    // Private Route Tables (per AZ)
    const privateRt1a = new ec2.CfnRouteTable(this, 'RouteTablePrivate1a', {
      vpcId: vpc.ref,
      tags: [
        { key: 'Name', value: n.privateRouteTable1aName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPrivate1a', {
      subnetId: privateSubnet1a.ref,
      routeTableId: privateRt1a.ref,
    });

    const privateRt1d = new ec2.CfnRouteTable(this, 'RouteTablePrivate1d', {
      vpcId: vpc.ref,
      tags: [
        { key: 'Name', value: n.privateRouteTable1dName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPrivate1d', {
      subnetId: privateSubnet1d.ref,
      routeTableId: privateRt1d.ref,
    });

    // NAT Gateway (conditional)
    if (net.isCreateNatGateway) {
      const eip = new ec2.CfnEIP(this, 'EipNat', {
        tags: [
          { key: 'Name', value: n.eipNatName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      const natGw = new ec2.CfnNatGateway(this, 'NatGateway', {
        subnetId: publicSubnet1a.ref,
        allocationId: eip.attrAllocationId,
        tags: [
          { key: 'Name', value: n.natGwName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      new ec2.CfnRoute(this, 'RoutePrivateNat1a', {
        routeTableId: privateRt1a.ref,
        destinationCidrBlock: '0.0.0.0/0',
        natGatewayId: natGw.ref,
      });

      new ec2.CfnRoute(this, 'RoutePrivateNat1d', {
        routeTableId: privateRt1d.ref,
        destinationCidrBlock: '0.0.0.0/0',
        natGatewayId: natGw.ref,
      });
    }

    // VPC Flow Log (conditional)
    if (net.isEnabledVpcFlowLog) {
      const flowLogRole = iam.Role.fromRoleName(
        this,
        'FlowLogRoleLookup',
        n.flowLogRoleName,
      );

      const logGroup = new logs.LogGroup(this, 'FlowLogGroup', {
        logGroupName: n.flowLogGroupName,
        retention: logs.RetentionDays.ONE_MONTH,
        removalPolicy: cdk.RemovalPolicy.DESTROY,
      });

      new ec2.CfnFlowLog(this, 'VpcFlowLog', {
        resourceId: vpc.ref,
        resourceType: 'VPC',
        trafficType: 'ALL',
        logDestinationType: 'cloud-watch-logs',
        logGroupName: logGroup.logGroupName,
        deliverLogsPermissionArn: flowLogRole.roleArn,
        tags: [
          { key: 'Name', value: `${n.prefix}-vpc-flowlog` },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });
    }
  }
}
