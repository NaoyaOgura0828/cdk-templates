import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Lambda
  processFunction: {
    runtime: 'python3.13',
    handler: 'index.handler',
    memorySize: 128,
    timeout: 300,
  },
  errorHandlerFunction: {
    runtime: 'python3.13',
    handler: 'index.handler',
    memorySize: 128,
    timeout: 60,
  },

  // SQS
  sqsVisibilityTimeout: 30,
  sqsMessageRetentionPeriod: 345600,
  sqsReceiveWaitTime: 20,
  sqsDlqMaxReceiveCount: 3,

  // SNS
  snsNotificationEmail: 'admin@example.com',

  // StepFunctions
  sfnLoggingLevel: 'ALL',
  sfnIncludeExecutionData: true,
  sfnEnableXRayTracing: true,
};
