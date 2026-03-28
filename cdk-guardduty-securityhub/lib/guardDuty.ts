import * as cdk from 'aws-cdk-lib';
import * as guardduty from 'aws-cdk-lib/aws-guardduty';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface GuardDutyStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class GuardDutyStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: GuardDutyStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);
    const gd = config.guardDuty;

    const detectorName = n.guardDutyDetectorName;
    new guardduty.CfnDetector(this, 'Detector', {
      enable: true,
      findingPublishingFrequency: gd.findingPublishingFrequency,
      dataSources: {
        s3Logs: {
          enable: gd.enableS3Logs,
        },
        kubernetes: {
          auditLogs: {
            enable: gd.enableEksAudit,
          },
        },
        malwareProtection: {
          scanEc2InstanceWithFindings: {
            ebsVolumes: gd.enableMalwareProtection,
          },
        },
      },
      features: [
        {
          name: 'RDS_LOGIN_EVENTS',
          status: gd.enableRdsLogin ? 'ENABLED' : 'DISABLED',
        },
        {
          name: 'LAMBDA_NETWORK_LOGS',
          status: gd.enableLambdaNetworkActivity ? 'ENABLED' : 'DISABLED',
        },
      ],
      tags: [
        { key: 'Name', value: detectorName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
