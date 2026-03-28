#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { devConfig } from '../config/dev';
import { prodConfig } from '../config/prod';
import { EnvironmentConfig } from '../config/types';
import { IamRoleStack } from '../lib/iamRole';
import { LambdaStack } from '../lib/lambda';
import { SqsSnsStack } from '../lib/sqsSns';
import { StepFunctionsStack } from '../lib/stepFunctions';

const app = new cdk.App();
const envName = app.node.tryGetContext('env') as string | undefined;

function createStacks(config: EnvironmentConfig): void {
  const sys = 'template';
  const prefix = config.envType;
  const env = { account: config.account, region: config.region };

  new IamRoleStack(app, `${sys}-${prefix}-iam-role`, { config, env });
  new LambdaStack(app, `${sys}-${prefix}-lambda`, { config, env });
  new SqsSnsStack(app, `${sys}-${prefix}-sqs-sns`, { config, env });
  new StepFunctionsStack(app, `${sys}-${prefix}-stepfunctions`, { config, env });
}

if (envName === 'dev' || !envName) {
  createStacks(devConfig);
}
if (envName === 'prod' || !envName) {
  createStacks(prodConfig);
}

app.synth();
