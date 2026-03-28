import * as cdk from 'aws-cdk-lib';
import * as ram from 'aws-cdk-lib/aws-ram';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface ResourceAccessManagerStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class ResourceAccessManagerStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: ResourceAccessManagerStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Resolve Transit Gateway ID via CloudFormation export
    const transitGatewayId = cdk.Fn.importValue(`${n.prefix}-transitgateway-id`);

    new ram.CfnResourceShare(this, 'ResourceShareTransitGateway', {
      name: n.ramResourceShareName,
      resourceArns: [
        `arn:aws:ec2:${config.region}:${config.account}:transit-gateway/${transitGatewayId}`,
      ],
      allowExternalPrincipals: config.isAllowExternalPrincipals,
      permissionArns: [
        'arn:aws:ram::aws:permission/AWSRAMDefaultPermissionTransitGateway',
      ],
      principals: [config.destinationAccountId],
      tags: [
        { key: 'Name', value: n.ramResourceShareName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
