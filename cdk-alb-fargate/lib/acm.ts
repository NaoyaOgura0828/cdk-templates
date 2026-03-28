import * as cdk from 'aws-cdk-lib';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface AcmStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class AcmStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: AcmStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    if (config.customDomain) {
      const certificate = new acm.CfnCertificate(this, 'Certificate', {
        domainName: config.customDomain,
        validationMethod: 'DNS',
        tags: [
          { key: 'Name', value: n.acmCertificateName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });
    }
  }
}
