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
import { AlbStack } from '../lib/alb';
import { LaunchTemplateAsgStack } from '../lib/launchTemplateAsg';
import { Ec2BastionStack } from '../lib/ec2Bastion';

const app = new cdk.App();
const envName = app.node.tryGetContext('env') as string | undefined;

function createStacks(config: EnvironmentConfig): void {
  const sys = 'template';
  const prefix = config.envType;
  const env = { account: config.account, region: config.region };

  new NetworkStack(app, `${sys}-${prefix}-network`, { config, env });
  new IamRoleStack(app, `${sys}-${prefix}-iam-role`, { config, env });
  new KmsStack(app, `${sys}-${prefix}-kms`, { config, env });
  new SecurityGroupStack(app, `${sys}-${prefix}-securitygroup`, { config, env });
  new AlbStack(app, `${sys}-${prefix}-alb`, { config, env });
  new LaunchTemplateAsgStack(app, `${sys}-${prefix}-launchtemplate-asg`, { config, env });
  new Ec2BastionStack(app, `${sys}-${prefix}-ec2-bastion`, { config, env });
}

if (envName === 'dev' || !envName) {
  createStacks(devConfig);
}
if (envName === 'prod' || !envName) {
  createStacks(prodConfig);
}

app.synth();
