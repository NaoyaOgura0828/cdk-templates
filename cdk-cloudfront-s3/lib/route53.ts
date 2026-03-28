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

    if (!config.hostedZoneName) {
      return;
    }

    // HostedZone
    new route53.CfnHostedZone(this, 'HostedZone', {
      name: config.hostedZoneName,
      hostedZoneConfig: {
        comment: `Hosted zone for ${config.hostedZoneName}`,
      },
      hostedZoneTags: [
        { key: 'Name', value: config.hostedZoneName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // A Record (ALIAS to CloudFront) - optional, when domainName is configured
    if (config.domainName) {
      new route53.CfnRecordSet(this, 'AliasRecord', {
        hostedZoneName: `${config.hostedZoneName}.`,
        name: `${config.domainName}.`,
        type: 'A',
        aliasTarget: {
          dnsName: `dxxxxxxxxxxxxxxx.cloudfront.net`,
          hostedZoneId: 'Z2FDTNDATAQYW2', // CloudFront global hosted zone ID
          evaluateTargetHealth: false,
        },
        comment: `Alias to CloudFront distribution for ${config.domainName}`,
      });
    }
  }
}
