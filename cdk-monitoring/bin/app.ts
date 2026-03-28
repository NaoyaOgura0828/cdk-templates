#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { devConfig } from '../config/dev';
import { prodConfig } from '../config/prod';
import { EnvironmentConfig } from '../config/types';
import { SnsStack } from '../lib/sns';
import { AlarmStack } from '../lib/alarm';
import { DashboardStack } from '../lib/dashboard';

const app = new cdk.App();
const envName = app.node.tryGetContext('env') as string | undefined;

function createStacks(config: EnvironmentConfig): void {
  const sys = 'mon';
  const prefix = config.envType;
  const env = { account: config.account, region: config.region };

  new SnsStack(app, `${sys}-${prefix}-sns`, { config, env });
  new AlarmStack(app, `${sys}-${prefix}-alarm`, { config, env });
  new DashboardStack(app, `${sys}-${prefix}-dashboard`, { config, env });
}

if (envName === 'dev' || !envName) {
  createStacks(devConfig);
}
if (envName === 'prod' || !envName) {
  createStacks(prodConfig);
}

app.synth();
