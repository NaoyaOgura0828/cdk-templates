import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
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
  lambdaMemorySize: 512,
  lambdaTimeout: 120,
  lambdaBatchSize: 10,

  // SQS
  sqsVisibilityTimeout: 600,
  sqsMessageRetentionPeriod: 1209600,
  sqsDlqMaxReceiveCount: 5,

  // Observability
  enableXRay: true,
};
