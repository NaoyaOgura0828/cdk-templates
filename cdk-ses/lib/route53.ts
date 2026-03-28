import * as cdk from 'aws-cdk-lib';
import * as route53 from 'aws-cdk-lib/aws-route53';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface Route53StackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class Route53Stack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: Route53StackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    new route53.CfnHostedZone(this, 'HostedZoneParentNakedDomain', {
      name: config.parentNakedDomain,
      hostedZoneConfig: {
        comment: 'Domain for Bastion',
      },
      hostedZoneTags: [
        { key: 'Name', value: config.parentNakedDomain },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
