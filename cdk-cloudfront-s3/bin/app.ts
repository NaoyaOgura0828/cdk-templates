#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { devConfig } from '../config/dev';
import { prodConfig } from '../config/prod';
import { EnvironmentConfig } from '../config/types';
import { S3Stack } from '../lib/s3';
import { AcmStack } from '../lib/acm';
import { CloudFrontStack } from '../lib/cloudFront';
import { Route53Stack } from '../lib/route53';

const app = new cdk.App();
const envName = app.node.tryGetContext('env') as string | undefined;

function createStacks(config: EnvironmentConfig): void {
  const sys = 'template';
  const prefix = config.envType;
  const env = { account: config.account, region: config.region };

  new S3Stack(app, `${sys}-${prefix}-s3`, { config, env });
  new AcmStack(app, `${sys}-${prefix}-acm`, { config, env });
  new CloudFrontStack(app, `${sys}-${prefix}-cloudfront`, { config, env });
  new Route53Stack(app, `${sys}-${prefix}-route53`, { config, env });
}

if (envName === 'dev' || !envName) {
  createStacks(devConfig);
}
if (envName === 'prod' || !envName) {
  createStacks(prodConfig);
}

app.synth();
