import * as cdk from 'aws-cdk-lib';
import * as securityhub from 'aws-cdk-lib/aws-securityhub';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface SecurityHubStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class SecurityHubStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: SecurityHubStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);
    const sh = config.securityHub;

    new securityhub.CfnHub(this, 'Hub', {
      autoEnableControls: sh.autoEnableControls,
      controlFindingGenerator: 'SECURITY_CONTROL',
      enableDefaultStandards: false,
      tags: {
        Name: n.securityHubName,
        SystemName: n.sys,
        EnvType: config.envType,
      },
    });

    if (sh.enableFoundationalBestPractices) {
      new securityhub.CfnStandard(this, 'FoundationalBestPractices', {
        standardsArn: `arn:aws:securityhub:${config.region}::standards/aws-foundational-security-best-practices/v/1.0.0`,
      });
    }

    if (sh.enableCisBenchmark) {
      new securityhub.CfnStandard(this, 'CisBenchmark', {
        standardsArn: `arn:aws:securityhub:::ruleset/cis-aws-foundations-benchmark/v/1.2.0`,
      });
    }
  }
}
