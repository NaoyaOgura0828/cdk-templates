#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { devConfig } from '../config/dev';
import { prodConfig } from '../config/prod';
import { EnvironmentConfig } from '../config/types';
import { NetworkStack } from '../lib/network';
import { IamRoleStack } from '../lib/iamRole';
import { SecurityGroupStack } from '../lib/securityGroup';
import { EcrStack } from '../lib/ecr';
import { EcsStack } from '../lib/ecs';
import { Route53Stack } from '../lib/route53';

const app = new cdk.App();
const envName = app.node.tryGetContext('env') as string | undefined;

function createStacks(config: EnvironmentConfig): void {
  const sys = 'template';
  const prefix = config.envType;
  const env = { account: config.account, region: config.region };

  new NetworkStack(app, `${sys}-${prefix}-network`, { config, env });
  new IamRoleStack(app, `${sys}-${prefix}-iam-role`, { config, env });
  new SecurityGroupStack(app, `${sys}-${prefix}-securitygroup`, { config, env });
  new EcrStack(app, `${sys}-${prefix}-ecr`, { config, env });
  new EcsStack(app, `${sys}-${prefix}-ecs`, { config, env });
  new Route53Stack(app, `${sys}-${prefix}-route53`, { config, env });
}

if (envName === 'dev' || !envName) {
  createStacks(devConfig);
}
if (envName === 'prod' || !envName) {
  createStacks(prodConfig);
}

app.synth();
