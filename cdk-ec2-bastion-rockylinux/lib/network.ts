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

    // ---------- VPC ----------
    const vpc = new ec2.CfnVPC(this, 'Vpc', {
      cidrBlock: config.vpcCidrBlock,
      instanceTenancy: 'default',
      enableDnsSupport: true,
      enableDnsHostnames: true,
      tags: [
        { key: 'Name', value: n.vpcName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // ---------- Public Subnets ----------
    const subnetPublic1a = new ec2.CfnSubnet(this, 'SubnetPublic1a', {
      vpcId: vpc.ref,
      cidrBlock: config.subnetPublicCidrBlock1a,
      availabilityZone: `${config.region}a`,
      mapPublicIpOnLaunch: true,
      tags: [
        { key: 'Name', value: n.subnetPublic1aName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    const subnetPublic1d = new ec2.CfnSubnet(this, 'SubnetPublic1d', {
      vpcId: vpc.ref,
      cidrBlock: config.subnetPublicCidrBlock1d,
      availabilityZone: `${config.region}d`,
      mapPublicIpOnLaunch: true,
      tags: [
        { key: 'Name', value: n.subnetPublic1dName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // ---------- Internet Gateway ----------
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

    // ---------- Public Route Table ----------
    const routeTablePublic = new ec2.CfnRouteTable(this, 'RouteTablePublic', {
      vpcId: vpc.ref,
      tags: [
        { key: 'Name', value: n.routeTablePublicName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    const routePublicIgw = new ec2.CfnRoute(this, 'RoutePublicIgw', {
      routeTableId: routeTablePublic.ref,
      destinationCidrBlock: '0.0.0.0/0',
      gatewayId: igw.ref,
    });
    routePublicIgw.addDependency(igwAttachment);

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPublic1a', {
      subnetId: subnetPublic1a.ref,
      routeTableId: routeTablePublic.ref,
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPublic1d', {
      subnetId: subnetPublic1d.ref,
      routeTableId: routeTablePublic.ref,
    });

    // ---------- Private Subnets ----------
    const subnetPrivate1a = new ec2.CfnSubnet(this, 'SubnetPrivate1a', {
      vpcId: vpc.ref,
      cidrBlock: config.subnetPrivateCidrBlock1a,
      availabilityZone: `${config.region}a`,
      mapPublicIpOnLaunch: false,
      tags: [
        { key: 'Name', value: n.subnetPrivate1aName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    const subnetPrivate1d = new ec2.CfnSubnet(this, 'SubnetPrivate1d', {
      vpcId: vpc.ref,
      cidrBlock: config.subnetPrivateCidrBlock1d,
      availabilityZone: `${config.region}d`,
      mapPublicIpOnLaunch: false,
      tags: [
        { key: 'Name', value: n.subnetPrivate1dName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // ---------- Private Route Tables ----------
    const routeTablePrivate1a = new ec2.CfnRouteTable(this, 'RouteTablePrivate1a', {
      vpcId: vpc.ref,
      tags: [
        { key: 'Name', value: n.routeTablePrivate1aName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    const routeTablePrivate1d = new ec2.CfnRouteTable(this, 'RouteTablePrivate1d', {
      vpcId: vpc.ref,
      tags: [
        { key: 'Name', value: n.routeTablePrivate1dName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // ---------- NAT Gateway (conditional) ----------
    if (config.isCreateNatGateway) {
      const eipNatGw1a = new ec2.CfnEIP(this, 'EipNatGateway1a', {
        domain: 'vpc',
        tags: [
          { key: 'Name', value: n.eipNatGateway1aName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      const eipNatGw1d = new ec2.CfnEIP(this, 'EipNatGateway1d', {
        domain: 'vpc',
        tags: [
          { key: 'Name', value: n.eipNatGateway1dName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      const natGw1a = new ec2.CfnNatGateway(this, 'NatGateway1a', {
        subnetId: subnetPublic1a.ref,
        connectivityType: 'public',
        allocationId: eipNatGw1a.attrAllocationId,
        tags: [
          { key: 'Name', value: n.natGateway1aName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      const natGw1d = new ec2.CfnNatGateway(this, 'NatGateway1d', {
        subnetId: subnetPublic1d.ref,
        connectivityType: 'public',
        allocationId: eipNatGw1d.attrAllocationId,
        tags: [
          { key: 'Name', value: n.natGateway1dName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      new ec2.CfnRoute(this, 'RoutePrivateNatGw1a', {
        routeTableId: routeTablePrivate1a.ref,
        destinationCidrBlock: '0.0.0.0/0',
        natGatewayId: natGw1a.ref,
      });

      new ec2.CfnRoute(this, 'RoutePrivateNatGw1d', {
        routeTableId: routeTablePrivate1d.ref,
        destinationCidrBlock: '0.0.0.0/0',
        natGatewayId: natGw1d.ref,
      });
    }

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPrivate1a', {
      subnetId: subnetPrivate1a.ref,
      routeTableId: routeTablePrivate1a.ref,
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPrivate1d', {
      subnetId: subnetPrivate1d.ref,
      routeTableId: routeTablePrivate1d.ref,
    });

    // ---------- VPC FlowLog ----------
    if (config.isEnabledVpcFlowLog) {
      const flowLogRole = iam.Role.fromRoleName(
        this,
        'FlowLogRoleLookup',
        n.iamRoleVpcFlowLogName,
      );

      const flowLogGroup = new logs.CfnLogGroup(this, 'VpcFlowLogGroup', {
        logGroupName: n.vpcFlowLogGroupName,
      });

      new ec2.CfnFlowLog(this, 'VpcFlowLog', {
        resourceType: 'VPC',
        resourceId: vpc.ref,
        trafficType: 'ALL',
        maxAggregationInterval: 600,
        logDestinationType: 'cloud-watch-logs',
        logGroupName: flowLogGroup.ref,
        deliverLogsPermissionArn: flowLogRole.roleArn,
        tags: [
          { key: 'Name', value: n.vpcFlowLogName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });
    }
  }
}
