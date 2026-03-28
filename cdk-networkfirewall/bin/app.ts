#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { devConfig } from '../config/dev';
import { prodConfig } from '../config/prod';
import { EnvironmentConfig } from '../config/types';
import { NetworkStack } from '../lib/network';
import { IamRoleStack } from '../lib/iamRole';
import { NetworkFirewallStack } from '../lib/networkFirewall';
import { CloudWatchLogsStack } from '../lib/cloudWatchLogs';

const app = new cdk.App();
const envName = app.node.tryGetContext('env') as string | undefined;

function createStacks(config: EnvironmentConfig): void {
  const sys = 'template';
  const prefix = config.envType;
  const env = { account: config.account, region: config.region };

  new NetworkStack(app, `${sys}-${prefix}-network`, { config, env });
  new IamRoleStack(app, `${sys}-${prefix}-iam-role`, { config, env });
  new NetworkFirewallStack(app, `${sys}-${prefix}-networkfirewall`, { config, env });
  new CloudWatchLogsStack(app, `${sys}-${prefix}-cloudwatch-logs`, { config, env });
}

if (envName === 'dev' || !envName) {
  createStacks(devConfig);
}
if (envName === 'prod' || !envName) {
  createStacks(prodConfig);
}

app.synth();
