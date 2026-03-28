export type EnvType = 'dev' | 'prod';
export type ProcessingMode = 'lambda-direct' | 'sqs-lambda';

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // S3
  readonly sourceBucketSuffix: string;
  readonly enableProcessedBucket: boolean;
  readonly enableVersioning: boolean;

  // EventBridge
  readonly eventPrefix: string;
  readonly eventSuffix: string;

  // Processing
  readonly processingMode: ProcessingMode;
  readonly lambdaRuntime: string;
  readonly lambdaHandler: string;
  readonly lambdaMemorySize: number;
  readonly lambdaTimeout: number;
  readonly lambdaBatchSize: number;

  // SQS
  readonly sqsVisibilityTimeout: number;
  readonly sqsMessageRetentionPeriod: number;
  readonly sqsDlqMaxReceiveCount: number;

  // Observability
  readonly enableXRay: boolean;
}
