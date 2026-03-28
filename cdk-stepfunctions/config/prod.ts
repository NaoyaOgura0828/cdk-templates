import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Lambda
  processFunction: {
    runtime: 'python3.13',
    handler: 'index.handler',
    memorySize: 256,
    timeout: 300,
  },
  errorHandlerFunction: {
    runtime: 'python3.13',
    handler: 'index.handler',
    memorySize: 256,
    timeout: 60,
  },

  // SQS
  sqsVisibilityTimeout: 60,
  sqsMessageRetentionPeriod: 1209600,
  sqsReceiveWaitTime: 20,
  sqsDlqMaxReceiveCount: 5,

  // SNS
  snsNotificationEmail: 'admin@example.com',

  // StepFunctions
  sfnLoggingLevel: 'ERROR',
  sfnIncludeExecutionData: false,
  sfnEnableXRayTracing: true,
};
