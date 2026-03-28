import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as logs from 'aws-cdk-lib/aws-logs';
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
      cidrBlock: net.vpcCidr,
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
    const publicSubnet1 = new ec2.CfnSubnet(this, 'SubnetPublic1a', {
      vpcId: vpc.ref,
      cidrBlock: net.publicSubnetCidrs[0],
      availabilityZone: `${config.region}a`,
      mapPublicIpOnLaunch: true,
      tags: [
        { key: 'Name', value: n.publicSubnet1Name },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    const publicSubnet2 = new ec2.CfnSubnet(this, 'SubnetPublic1c', {
      vpcId: vpc.ref,
      cidrBlock: net.publicSubnetCidrs[1],
      availabilityZone: `${config.region}c`,
      mapPublicIpOnLaunch: true,
      tags: [
        { key: 'Name', value: n.publicSubnet2Name },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Private Subnets
    const privateSubnet1 = new ec2.CfnSubnet(this, 'SubnetPrivate1a', {
      vpcId: vpc.ref,
      cidrBlock: net.privateSubnetCidrs[0],
      availabilityZone: `${config.region}a`,
      mapPublicIpOnLaunch: false,
      tags: [
        { key: 'Name', value: n.privateSubnet1Name },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    const privateSubnet2 = new ec2.CfnSubnet(this, 'SubnetPrivate1c', {
      vpcId: vpc.ref,
      cidrBlock: net.privateSubnetCidrs[1],
      availabilityZone: `${config.region}c`,
      mapPublicIpOnLaunch: false,
      tags: [
        { key: 'Name', value: n.privateSubnet2Name },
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

    // Public Route Table
    const publicRouteTable = new ec2.CfnRouteTable(this, 'RouteTablePublic', {
      vpcId: vpc.ref,
      tags: [
        { key: 'Name', value: n.publicRouteTableName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    const publicRoute = new ec2.CfnRoute(this, 'RoutePublicIgw', {
      routeTableId: publicRouteTable.ref,
      destinationCidrBlock: '0.0.0.0/0',
      gatewayId: igw.ref,
    });
    publicRoute.addDependency(igwAttachment);

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPublic1a', {
      subnetId: publicSubnet1.ref,
      routeTableId: publicRouteTable.ref,
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPublic1c', {
      subnetId: publicSubnet2.ref,
      routeTableId: publicRouteTable.ref,
    });

    // Private Route Table
    const privateRouteTable = new ec2.CfnRouteTable(this, 'RouteTablePrivate', {
      vpcId: vpc.ref,
      tags: [
        { key: 'Name', value: n.privateRouteTableName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPrivate1a', {
      subnetId: privateSubnet1.ref,
      routeTableId: privateRouteTable.ref,
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPrivate1c', {
      subnetId: privateSubnet2.ref,
      routeTableId: privateRouteTable.ref,
    });

    // NAT Gateway (conditional)
    if (net.isCreateNatGateway) {
      const eip = new ec2.CfnEIP(this, 'EipNatGw', {
        tags: [
          { key: 'Name', value: n.eipName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      const natGw = new ec2.CfnNatGateway(this, 'NatGateway', {
        allocationId: eip.attrAllocationId,
        subnetId: publicSubnet1.ref,
        tags: [
          { key: 'Name', value: n.natGwName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      new ec2.CfnRoute(this, 'RoutePrivateNat', {
        routeTableId: privateRouteTable.ref,
        destinationCidrBlock: '0.0.0.0/0',
        natGatewayId: natGw.ref,
      });
    }

    // VPC Flow Log (conditional)
    if (net.isEnabledVpcFlowLog) {
      const flowLogRole = iam.Role.fromRoleName(
        this,
        'FlowLogRoleLookup',
        n.flowLogDeliveryRoleName,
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
          { key: 'Name', value: n.flowLogName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });
    }
  }
}
