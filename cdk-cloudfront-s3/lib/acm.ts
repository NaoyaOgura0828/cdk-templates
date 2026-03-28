import * as cdk from 'aws-cdk-lib';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface AcmStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

/**
 * ACM Certificate stack.
 * NOTE: For CloudFront, the certificate MUST be in us-east-1.
 * Deploy this stack with env.region = 'us-east-1' and reference
 * the certificate ARN in CloudFront config via acmCertificateArn.
 */
export class AcmStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: AcmStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    if (!config.customDomain) {
      return;
    }

    new acm.CfnCertificate(this, 'Certificate', {
      domainName: config.customDomain,
      validationMethod: 'DNS',
      tags: [
        { key: 'Name', value: `${n.prefix}-acm-certificate` },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
