import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface TransitGatewayStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class TransitGatewayStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: TransitGatewayStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    new ec2.CfnTransitGateway(this, 'TransitGateway', {
      description: n.transitGatewayName,
      amazonSideAsn: config.amazonSideAsn,
      dnsSupport: config.isDnsSupport,
      vpnEcmpSupport: config.isVpnEcmpSupport,
      defaultRouteTableAssociation: config.isDefaultRouteTableAssociation,
      defaultRouteTablePropagation: config.isDefaultRouteTablePropagation,
      multicastSupport: config.isMulticastSupport,
      autoAcceptSharedAttachments: config.isAutoAcceptSharedAttachments,
      transitGatewayCidrBlocks: config.transitGatewayCidrBlock
        ? [config.transitGatewayCidrBlock]
        : undefined,
      tags: [
        { key: 'Name', value: n.transitGatewayName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
