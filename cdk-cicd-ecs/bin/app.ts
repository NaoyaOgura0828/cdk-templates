#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { devConfig } from '../config/dev';
import { prodConfig } from '../config/prod';
import { EnvironmentConfig } from '../config/types';
import { IamRoleStack } from '../lib/iamRole';
import { EcrStack } from '../lib/ecr';
import { S3Stack } from '../lib/s3';
import { CodeBuildStack } from '../lib/codeBuild';
import { CodePipelineStack } from '../lib/codePipeline';

const app = new cdk.App();
const envName = app.node.tryGetContext('env') as string | undefined;

function createStacks(config: EnvironmentConfig): void {
  const sys = 'template';
  const prefix = config.envType;
  const env = { account: config.account, region: config.region };

  new IamRoleStack(app, `${sys}-${prefix}-iam-role`, { config, env });
  new EcrStack(app, `${sys}-${prefix}-ecr`, { config, env });
  new S3Stack(app, `${sys}-${prefix}-s3`, { config, env });
  new CodeBuildStack(app, `${sys}-${prefix}-codebuild`, { config, env });
  new CodePipelineStack(app, `${sys}-${prefix}-codepipeline`, { config, env });
}

if (envName === 'dev' || !envName) {
  createStacks(devConfig);
}
if (envName === 'prod' || !envName) {
  createStacks(prodConfig);
}

app.synth();
