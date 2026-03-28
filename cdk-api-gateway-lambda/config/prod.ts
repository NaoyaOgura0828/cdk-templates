import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Lambda
  lambda: {
    functionName: 'api-handler',
    runtime: 'python3.12',
    handler: 'index.handler',
    memorySize: 512,
    timeout: 30,
    enableXRay: true,
    reservedConcurrency: 100,
    environmentVariables: {
      LOG_LEVEL: 'INFO',
    },
  },

  // API Gateway
  apiGateway: {
    stageName: 'prod',
    endpointType: 'REGIONAL',
    throttleBurstLimit: 200,
    throttleRateLimit: 500,
    enableAccessLogging: true,
    cognitoUserPoolArn: undefined,
    enableApiKey: true,
  },

  // WAF
  waf: {
    enableWaf: true,
    rateLimitPerIp: 2000,
  },
};
