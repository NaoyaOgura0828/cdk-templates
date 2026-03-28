import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface TransitGatewayAttachmentStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class TransitGatewayAttachmentStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: TransitGatewayAttachmentStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Resolve Transit Gateway ID: use explicit ID if provided, otherwise lookup via naming
    const transitGatewayId = config.transitGatewayId
      ?? cdk.Fn.importValue(`${n.prefix}-transitgateway-id`);

    // Resolve VPC and Subnet IDs via CloudFormation exports (physical name-based lookup)
    const vpcId = cdk.Fn.importValue(`${n.prefix}-vpc-id`);
    const subnetPrivate1aId = cdk.Fn.importValue(`${n.prefix}-subnet-private-1a-id`);
    const subnetPrivate1dId = cdk.Fn.importValue(`${n.prefix}-subnet-private-1d-id`);
    const routeTablePrivate1aId = cdk.Fn.importValue(`${n.prefix}-routetable-private-1a-id`);
    const routeTablePrivate1dId = cdk.Fn.importValue(`${n.prefix}-routetable-private-1d-id`);

    // Transit Gateway VPC Attachment
    const attachment = new ec2.CfnTransitGatewayVpcAttachment(this, 'TransitGatewayAttachmentVpc', {
      transitGatewayId,
      options: {
        DnsSupport: config.attachmentDnsSupport,
        Ipv6Support: config.attachmentIpv6Support,
        ApplianceModeSupport: config.attachmentApplianceModeSupport,
      },
      vpcId,
      subnetIds: [subnetPrivate1aId, subnetPrivate1dId],
      tags: [
        { key: 'Name', value: n.transitGatewayAttachmentVpcName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Transit Gateway Route Table
    const tgwRouteTable = new ec2.CfnTransitGatewayRouteTable(this, 'TransitGatewayRouteTable', {
      transitGatewayId,
      tags: [
        { key: 'Name', value: n.transitGatewayRouteTableName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Route Table Association for source attachment
    new ec2.CfnTransitGatewayRouteTableAssociation(this, 'TgwRouteTableAssociationSource', {
      transitGatewayRouteTableId: tgwRouteTable.ref,
      transitGatewayAttachmentId: attachment.ref,
    });

    // Route Table Propagation for source attachment
    new ec2.CfnTransitGatewayRouteTablePropagation(this, 'TgwRouteTablePropagationSource', {
      transitGatewayRouteTableId: tgwRouteTable.ref,
      transitGatewayAttachmentId: attachment.ref,
    });

    // Conditional: Route Table Association + Propagation for destination attachment
    if (config.destinationAttachmentId) {
      new ec2.CfnTransitGatewayRouteTableAssociation(this, 'TgwRouteTableAssociationDestination', {
        transitGatewayRouteTableId: tgwRouteTable.ref,
        transitGatewayAttachmentId: config.destinationAttachmentId,
      });

      new ec2.CfnTransitGatewayRouteTablePropagation(this, 'TgwRouteTablePropagationDestination', {
        transitGatewayRouteTableId: tgwRouteTable.ref,
        transitGatewayAttachmentId: config.destinationAttachmentId,
      });
    }

    // VPC Routes: Routes in private route tables pointing to Transit Gateway
    new ec2.CfnRoute(this, 'RouteTransitGatewayPrivate1a', {
      routeTableId: routeTablePrivate1aId,
      destinationCidrBlock: config.destinationCidrBlock,
      transitGatewayId,
    });

    new ec2.CfnRoute(this, 'RouteTransitGatewayPrivate1d', {
      routeTableId: routeTablePrivate1dId,
      destinationCidrBlock: config.destinationCidrBlock,
      transitGatewayId,
    });
  }
}
