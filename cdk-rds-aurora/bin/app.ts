#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { devConfig } from '../config/dev';
import { prodConfig } from '../config/prod';
import { EnvironmentConfig } from '../config/types';
import { NetworkStack } from '../lib/network';
import { IamRoleStack } from '../lib/iamRole';
import { KmsStack } from '../lib/kms';
import { SecurityGroupStack } from '../lib/securityGroup';
import { RdsStack } from '../lib/rds';
import { SecretsManagerStack } from '../lib/secretsManager';

const app = new cdk.App();
const envName = app.node.tryGetContext('env') as string | undefined;

function createStacks(config: EnvironmentConfig): void {
  const sys = 'template';
  const prefix = config.envType;
  const env = { account: config.account, region: config.region };

  new IamRoleStack(app, `${sys}-${prefix}-iam-role`, { config, env });
  new NetworkStack(app, `${sys}-${prefix}-network`, { config, env });
  new KmsStack(app, `${sys}-${prefix}-kms`, { config, env });
  new SecurityGroupStack(app, `${sys}-${prefix}-securitygroup`, { config, env });
  new RdsStack(app, `${sys}-${prefix}-rds`, { config, env });
  new SecretsManagerStack(app, `${sys}-${prefix}-secretsmanager`, { config, env });
}

if (envName === 'dev' || !envName) {
  createStacks(devConfig);
}
if (envName === 'prod' || !envName) {
  createStacks(prodConfig);
}

app.synth();
