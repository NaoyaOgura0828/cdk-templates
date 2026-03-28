#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { devConfig } from '../config/dev';
import { prodConfig } from '../config/prod';
import { EnvironmentConfig } from '../config/types';
import { IamRoleStack } from '../lib/iamRole';
import { NetworkStack } from '../lib/network';
import { TransitGatewayStack } from '../lib/transitGateway';
import { TransitGatewayAttachmentStack } from '../lib/transitGatewayAttachment';
import { ResourceAccessManagerStack } from '../lib/resourceAccessManager';

const app = new cdk.App();
const envName = app.node.tryGetContext('env') as string | undefined;

function createStacks(config: EnvironmentConfig): void {
  const sys = 'template';
  const prefix = config.envType;
  const env = { account: config.account, region: config.region };

  new IamRoleStack(app, `${sys}-${prefix}-iam-role`, { config, env });
  new NetworkStack(app, `${sys}-${prefix}-network`, { config, env });
  new TransitGatewayStack(app, `${sys}-${prefix}-transitgateway`, { config, env });
  new TransitGatewayAttachmentStack(app, `${sys}-${prefix}-transitgateway-attachment`, { config, env });
  new ResourceAccessManagerStack(app, `${sys}-${prefix}-resourceaccessmanager`, { config, env });
}

if (envName === 'dev' || !envName) {
  createStacks(devConfig);
}
if (envName === 'prod' || !envName) {
  createStacks(prodConfig);
}

app.synth();
