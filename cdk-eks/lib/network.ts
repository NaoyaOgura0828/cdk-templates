import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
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

    const routePublicIgw = new ec2.CfnRoute(this, 'RoutePublicInternetGateway', {
      routeTableId: routeTablePublic.ref,
      destinationCidrBlock: '0.0.0.0/0',
      gatewayId: igw.ref,
    });
    routePublicIgw.addDependency(igwAttachment);

    new ec2.CfnSubnetRouteTableAssociation(this, 'RouteTablePublicAssociation1a', {
      subnetId: subnetPublic1a.ref,
      routeTableId: routeTablePublic.ref,
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'RouteTablePublicAssociation1d', {
      subnetId: subnetPublic1d.ref,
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

    // Private Route Tables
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

    // NAT Gateway (conditional)
    if (config.isCreateNatGateway) {
      const eipNatGateway1a = new ec2.CfnEIP(this, 'EipNatGateway1a', {
        domain: 'vpc',
        tags: [
          { key: 'Name', value: n.eipNatGateway1aName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      const eipNatGateway1d = new ec2.CfnEIP(this, 'EipNatGateway1d', {
        domain: 'vpc',
        tags: [
          { key: 'Name', value: n.eipNatGateway1dName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      const natGateway1a = new ec2.CfnNatGateway(this, 'NatGateway1a', {
        subnetId: subnetPublic1a.ref,
        connectivityType: 'public',
        allocationId: eipNatGateway1a.attrAllocationId,
        tags: [
          { key: 'Name', value: n.natGateway1aName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      const natGateway1d = new ec2.CfnNatGateway(this, 'NatGateway1d', {
        subnetId: subnetPublic1d.ref,
        connectivityType: 'public',
        allocationId: eipNatGateway1d.attrAllocationId,
        tags: [
          { key: 'Name', value: n.natGateway1dName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      new ec2.CfnRoute(this, 'RoutePrivateNatGateway1a', {
        routeTableId: routeTablePrivate1a.ref,
        destinationCidrBlock: '0.0.0.0/0',
        natGatewayId: natGateway1a.ref,
      });

      new ec2.CfnRoute(this, 'RoutePrivateNatGateway1d', {
        routeTableId: routeTablePrivate1d.ref,
        destinationCidrBlock: '0.0.0.0/0',
        natGatewayId: natGateway1d.ref,
      });
    }

    new ec2.CfnSubnetRouteTableAssociation(this, 'RouteTablePrivateAssociation1a', {
      subnetId: subnetPrivate1a.ref,
      routeTableId: routeTablePrivate1a.ref,
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'RouteTablePrivateAssociation1d', {
      subnetId: subnetPrivate1d.ref,
      routeTableId: routeTablePrivate1d.ref,
    });

    // CfnOutputs for cross-stack references
    new cdk.CfnOutput(this, 'VpcIdOutput', {
      value: vpc.ref,
      exportName: n.exportVpcId,
    });
    new cdk.CfnOutput(this, 'SubnetPublic1aIdOutput', {
      value: subnetPublic1a.ref,
      exportName: n.exportSubnetPublic1aId,
    });
    new cdk.CfnOutput(this, 'SubnetPublic1dIdOutput', {
      value: subnetPublic1d.ref,
      exportName: n.exportSubnetPublic1dId,
    });
    new cdk.CfnOutput(this, 'SubnetPrivate1aIdOutput', {
      value: subnetPrivate1a.ref,
      exportName: n.exportSubnetPrivate1aId,
    });
    new cdk.CfnOutput(this, 'SubnetPrivate1dIdOutput', {
      value: subnetPrivate1d.ref,
      exportName: n.exportSubnetPrivate1dId,
    });

    // VPC FlowLog
    if (config.isEnabledVpcFlowLog) {
      const flowLogRole = iam.Role.fromRoleName(
        this,
        'FlowLogRole',
        n.vpcFlowLogRoleName,
      );

      new ec2.CfnFlowLog(this, 'VpcFlowLog', {
        resourceType: 'VPC',
        resourceId: vpc.ref,
        trafficType: 'ALL',
        maxAggregationInterval: 600,
        logDestinationType: 'cloud-watch-logs',
        logGroupName: n.flowLogGroupName,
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
