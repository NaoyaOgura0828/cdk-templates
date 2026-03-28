import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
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

    // VPC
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

    // Public Subnets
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

    const subnetPublic1c = new ec2.CfnSubnet(this, 'SubnetPublic1c', {
      vpcId: vpc.ref,
      cidrBlock: config.subnetPublicCidrBlock1c,
      availabilityZone: `${config.region}c`,
      mapPublicIpOnLaunch: true,
      tags: [
        { key: 'Name', value: n.subnetPublic1cName },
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

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPublic1c', {
      subnetId: subnetPublic1c.ref,
      routeTableId: routeTablePublic.ref,
    });

    // Private Subnets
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

    const subnetPrivate1c = new ec2.CfnSubnet(this, 'SubnetPrivate1c', {
      vpcId: vpc.ref,
      cidrBlock: config.subnetPrivateCidrBlock1c,
      availabilityZone: `${config.region}c`,
      mapPublicIpOnLaunch: false,
      tags: [
        { key: 'Name', value: n.subnetPrivate1cName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Private Route Tables
    const routeTablePrivate1a = new ec2.CfnRouteTable(this, 'RouteTablePrivate1a', {
      vpcId: vpc.ref,
      tags: [
        { key: 'Name', value: n.routeTablePrivate1aName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    const routeTablePrivate1c = new ec2.CfnRouteTable(this, 'RouteTablePrivate1c', {
      vpcId: vpc.ref,
      tags: [
        { key: 'Name', value: n.routeTablePrivate1cName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPrivate1a', {
      subnetId: subnetPrivate1a.ref,
      routeTableId: routeTablePrivate1a.ref,
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'RtAssocPrivate1c', {
      subnetId: subnetPrivate1c.ref,
      routeTableId: routeTablePrivate1c.ref,
    });

    // NAT Gateway (conditional)
    if (config.isCreateNatGateway) {
      const eip1a = new ec2.CfnEIP(this, 'EipNatGateway1a', {
        domain: 'vpc',
        tags: [
          { key: 'Name', value: n.eipNatGateway1aName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      const eip1c = new ec2.CfnEIP(this, 'EipNatGateway1c', {
        domain: 'vpc',
        tags: [
          { key: 'Name', value: n.eipNatGateway1cName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      const natGw1a = new ec2.CfnNatGateway(this, 'NatGateway1a', {
        subnetId: subnetPublic1a.ref,
        connectivityType: 'public',
        allocationId: eip1a.attrAllocationId,
        tags: [
          { key: 'Name', value: n.natGateway1aName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      const natGw1c = new ec2.CfnNatGateway(this, 'NatGateway1c', {
        subnetId: subnetPublic1c.ref,
        connectivityType: 'public',
        allocationId: eip1c.attrAllocationId,
        tags: [
          { key: 'Name', value: n.natGateway1cName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      new ec2.CfnRoute(this, 'RoutePrivateNatGateway1a', {
        routeTableId: routeTablePrivate1a.ref,
        destinationCidrBlock: '0.0.0.0/0',
        natGatewayId: natGw1a.ref,
      });

      new ec2.CfnRoute(this, 'RoutePrivateNatGateway1c', {
        routeTableId: routeTablePrivate1c.ref,
        destinationCidrBlock: '0.0.0.0/0',
        natGatewayId: natGw1c.ref,
      });
    }

    // VPC FlowLog (conditional)
    if (config.isEnabledVpcFlowLog) {
      new ec2.CfnFlowLog(this, 'VpcFlowLog', {
        resourceType: 'VPC',
        resourceId: vpc.ref,
        trafficType: 'ALL',
        maxAggregationInterval: 600,
        logDestinationType: 'cloud-watch-logs',
        logGroupName: n.flowLogGroupName,
        deliverLogsPermissionArn: n.roleArn(this.account, n.flowLogRoleName),
        tags: [
          { key: 'Name', value: n.flowLogName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });
    }
  }
}
