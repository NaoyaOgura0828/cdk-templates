import * as cdk from 'aws-cdk-lib';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface CloudWatchLogsStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class CloudWatchLogsStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: CloudWatchLogsStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);
    const tags = [
      { key: 'SystemName', value: n.sys },
      { key: 'EnvType', value: config.envType },
    ];

    // Network Firewall Alert Log Group
    const logGroup = new logs.CfnLogGroup(this, 'LogGroupNetworkFirewallAlert', {
      logGroupName: n.firewallAlertLogGroupName,
      ...(config.logRetentionInDays !== undefined && {
        retentionInDays: config.logRetentionInDays,
      }),
      tags: [{ key: 'Name', value: n.firewallAlertLogGroupName }, ...tags],
    });
  }
}
