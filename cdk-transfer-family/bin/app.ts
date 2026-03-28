#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { devConfig } from '../config/dev';
import { EnvironmentConfig } from '../config/types';
import { NetworkStack } from '../lib/network';
import { IamRoleStack } from '../lib/iamRole';
import { SecurityGroupStack } from '../lib/securityGroup';
import { S3Stack } from '../lib/s3';
import { TransferStack } from '../lib/transfer';

const app = new cdk.App();
const envName = app.node.tryGetContext('env') as string | undefined;

function createStacks(config: EnvironmentConfig): void {
  const sys = 'tf';
  const prefix = config.envType;
  const env = { account: config.account, region: config.region };

  new NetworkStack(app, `${sys}-${prefix}-network`, { config, env });
  new IamRoleStack(app, `${sys}-${prefix}-iam-role`, { config, env });
  new SecurityGroupStack(app, `${sys}-${prefix}-securitygroup`, { config, env });
  new S3Stack(app, `${sys}-${prefix}-s3`, { config, env });
  new TransferStack(app, `${sys}-${prefix}-transfer`, { config, env });
}

if (envName === 'dev' || !envName) {
  createStacks(devConfig);
}

app.synth();
