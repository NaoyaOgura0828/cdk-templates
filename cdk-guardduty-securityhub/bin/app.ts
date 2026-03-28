#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { devConfig } from '../config/dev';
import { prodConfig } from '../config/prod';
import { EnvironmentConfig } from '../config/types';
import { GuardDutyStack } from '../lib/guardDuty';
import { SecurityHubStack } from '../lib/securityHub';
import { ConfigStack } from '../lib/config';
import { NotificationStack } from '../lib/notification';

const app = new cdk.App();
const envName = app.node.tryGetContext('env') as string | undefined;

function createStacks(config: EnvironmentConfig): void {
  const sys = 'gsh';
  const prefix = config.envType;
  const env = { account: config.account, region: config.region };

  new GuardDutyStack(app, `${sys}-${prefix}-guardduty`, { config, env });
  new SecurityHubStack(app, `${sys}-${prefix}-securityhub`, { config, env });
  new ConfigStack(app, `${sys}-${prefix}-config`, { config, env });
  new NotificationStack(app, `${sys}-${prefix}-notification`, { config, env });
}

if (envName === 'dev' || !envName) {
  createStacks(devConfig);
}
if (envName === 'prod' || !envName) {
  createStacks(prodConfig);
}

app.synth();
