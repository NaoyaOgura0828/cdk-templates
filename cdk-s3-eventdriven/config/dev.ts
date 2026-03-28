import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // S3
  sourceBucketSuffix: 'incoming',
  enableProcessedBucket: true,
  enableVersioning: true,

  // EventBridge
  eventPrefix: 'uploads/',
  eventSuffix: '.csv',

  // Processing
  processingMode: 'sqs-lambda',
  lambdaRuntime: 'nodejs20.x',
  lambdaHandler: 'index.handler',
  lambdaMemorySize: 256,
  lambdaTimeout: 60,
  lambdaBatchSize: 10,

  // SQS
  sqsVisibilityTimeout: 300,
  sqsMessageRetentionPeriod: 345600,
  sqsDlqMaxReceiveCount: 3,

  // Observability
  enableXRay: true,
};
