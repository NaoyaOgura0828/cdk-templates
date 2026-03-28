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
    const tags = [
      { key: 'SystemName', value: n.sys },
      { key: 'EnvType', value: config.envType },
    ];

    // VPC
    const vpc = new ec2.CfnVPC(this, 'Vpc', {
      cidrBlock: config.vpcCidrBlock,
      enableDnsSupport: true,
      enableDnsHostnames: true,
      instanceTenancy: 'default',
      tags: [{ key: 'Name', value: n.vpcName }, ...tags],
    });

    // Public Subnets
    const subnetPublic1a = new ec2.CfnSubnet(this, 'SubnetPublic1a', {
      vpcId: vpc.ref,
      cidrBlock: config.subnetPublicCidrBlock1a,
      availabilityZone: `${config.region}a`,
      mapPublicIpOnLaunch: true,
      tags: [{ key: 'Name', value: n.subnetPublic1aName }, ...tags],
    });

    const subnetPublic1d = new ec2.CfnSubnet(this, 'SubnetPublic1d', {
      vpcId: vpc.ref,
      cidrBlock: config.subnetPublicCidrBlock1d,
      availabilityZone: `${config.region}d`,
      mapPublicIpOnLaunch: true,
      tags: [{ key: 'Name', value: n.subnetPublic1dName }, ...tags],
    });

    // Internet Gateway
    const igw = new ec2.CfnInternetGateway(this, 'InternetGateway', {
      tags: [{ key: 'Name', value: n.igwName }, ...tags],
    });

    const igwAttachment = new ec2.CfnVPCGatewayAttachment(this, 'VpcGatewayAttachment', {
      vpcId: vpc.ref,
      internetGatewayId: igw.ref,
    });

    // IGW Route Table (for ingress routing)
    const routeTableIgw = new ec2.CfnRouteTable(this, 'RouteTableInternetGateway', {
      vpcId: vpc.ref,
      tags: [{ key: 'Name', value: n.routeTableIgwName }, ...tags],
    });

    new ec2.CfnGatewayRouteTableAssociation(this, 'GatewayRouteTableAssociationIgw', {
      gatewayId: igw.ref,
      routeTableId: routeTableIgw.ref,
    });

    // Public Route Tables (per AZ for firewall endpoint routing)
    const routeTablePublic1a = new ec2.CfnRouteTable(this, 'RouteTablePublic1a', {
      vpcId: vpc.ref,
      tags: [{ key: 'Name', value: n.routeTablePublic1aName }, ...tags],
    });

    const routeTablePublic1d = new ec2.CfnRouteTable(this, 'RouteTablePublic1d', {
      vpcId: vpc.ref,
      tags: [{ key: 'Name', value: n.routeTablePublic1dName }, ...tags],
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'SubnetRouteTableAssociationPublic1a', {
      subnetId: subnetPublic1a.ref,
      routeTableId: routeTablePublic1a.ref,
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'SubnetRouteTableAssociationPublic1d', {
      subnetId: subnetPublic1d.ref,
      routeTableId: routeTablePublic1d.ref,
    });

    // Private Subnets
    const subnetPrivate1a = new ec2.CfnSubnet(this, 'SubnetPrivate1a', {
      vpcId: vpc.ref,
      cidrBlock: config.subnetPrivateCidrBlock1a,
      availabilityZone: `${config.region}a`,
      mapPublicIpOnLaunch: false,
      tags: [{ key: 'Name', value: n.subnetPrivate1aName }, ...tags],
    });

    const subnetPrivate1d = new ec2.CfnSubnet(this, 'SubnetPrivate1d', {
      vpcId: vpc.ref,
      cidrBlock: config.subnetPrivateCidrBlock1d,
      availabilityZone: `${config.region}d`,
      mapPublicIpOnLaunch: false,
      tags: [{ key: 'Name', value: n.subnetPrivate1dName }, ...tags],
    });

    // Private Route Tables
    const routeTablePrivate1a = new ec2.CfnRouteTable(this, 'RouteTablePrivate1a', {
      vpcId: vpc.ref,
      tags: [{ key: 'Name', value: n.routeTablePrivate1aName }, ...tags],
    });

    const routeTablePrivate1d = new ec2.CfnRouteTable(this, 'RouteTablePrivate1d', {
      vpcId: vpc.ref,
      tags: [{ key: 'Name', value: n.routeTablePrivate1dName }, ...tags],
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'SubnetRouteTableAssociationPrivate1a', {
      subnetId: subnetPrivate1a.ref,
      routeTableId: routeTablePrivate1a.ref,
    });

    new ec2.CfnSubnetRouteTableAssociation(this, 'SubnetRouteTableAssociationPrivate1d', {
      subnetId: subnetPrivate1d.ref,
      routeTableId: routeTablePrivate1d.ref,
    });

    // Private Route Tables -> IGW (for firewall endpoint return traffic)
    const routePrivate1aIgw = new ec2.CfnRoute(this, 'RoutePrivate1aInternetGateway', {
      routeTableId: routeTablePrivate1a.ref,
      destinationCidrBlock: '0.0.0.0/0',
      gatewayId: igw.ref,
    });
    routePrivate1aIgw.addDependency(igwAttachment);

    const routePrivate1dIgw = new ec2.CfnRoute(this, 'RoutePrivate1dInternetGateway', {
      routeTableId: routeTablePrivate1d.ref,
      destinationCidrBlock: '0.0.0.0/0',
      gatewayId: igw.ref,
    });
    routePrivate1dIgw.addDependency(igwAttachment);

    // NAT Gateway (conditional)
    if (config.isCreateNatGateway) {
      const eip1a = new ec2.CfnEIP(this, 'EipNatGateway1a', {
        domain: 'vpc',
        tags: [{ key: 'Name', value: n.eipNatGateway1aName }, ...tags],
      });

      const eip1d = new ec2.CfnEIP(this, 'EipNatGateway1d', {
        domain: 'vpc',
        tags: [{ key: 'Name', value: n.eipNatGateway1dName }, ...tags],
      });

      const natGw1a = new ec2.CfnNatGateway(this, 'NatGateway1a', {
        subnetId: subnetPublic1a.ref,
        connectivityType: 'public',
        allocationId: eip1a.attrAllocationId,
        tags: [{ key: 'Name', value: n.natGateway1aName }, ...tags],
      });

      const natGw1d = new ec2.CfnNatGateway(this, 'NatGateway1d', {
        subnetId: subnetPublic1d.ref,
        connectivityType: 'public',
        allocationId: eip1d.attrAllocationId,
        tags: [{ key: 'Name', value: n.natGateway1dName }, ...tags],
      });

      new ec2.CfnRoute(this, 'RoutePrivateNatGateway1a', {
        routeTableId: routeTablePrivate1a.ref,
        destinationCidrBlock: '0.0.0.0/0',
        natGatewayId: natGw1a.ref,
      });

      new ec2.CfnRoute(this, 'RoutePrivateNatGateway1d', {
        routeTableId: routeTablePrivate1d.ref,
        destinationCidrBlock: '0.0.0.0/0',
        natGatewayId: natGw1d.ref,
      });
    }

    // VPC FlowLog
    if (config.isEnabledVpcFlowLog) {
      const flowLogRoleArn = `arn:aws:iam::${this.account}:role/${n.flowLogRoleName}`;

      new ec2.CfnFlowLog(this, 'VpcFlowLog', {
        resourceType: 'VPC',
        resourceId: vpc.ref,
        trafficType: 'ALL',
        maxAggregationInterval: 600,
        logDestinationType: 'cloud-watch-logs',
        logGroupName: n.flowLogLogGroupName,
        deliverLogsPermissionArn: flowLogRoleArn,
        tags: [{ key: 'Name', value: n.flowLogName }, ...tags],
      });
    }
  }
}
