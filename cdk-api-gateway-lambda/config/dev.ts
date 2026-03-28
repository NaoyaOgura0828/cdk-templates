import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Lambda
  lambda: {
    functionName: 'api-handler',
    runtime: 'python3.12',
    handler: 'index.handler',
    memorySize: 256,
    timeout: 30,
    enableXRay: true,
    reservedConcurrency: undefined,
    environmentVariables: {
      LOG_LEVEL: 'DEBUG',
    },
  },

  // API Gateway
  apiGateway: {
    stageName: 'dev',
    endpointType: 'REGIONAL',
    throttleBurstLimit: 50,
    throttleRateLimit: 100,
    enableAccessLogging: true,
    cognitoUserPoolArn: undefined,
    enableApiKey: false,
  },

  // WAF
  waf: {
    enableWaf: true,
    rateLimitPerIp: 1000,
  },
};
