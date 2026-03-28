export type EnvType = 'dev' | 'prod';

export type LoggingLevel = 'ALL' | 'ERROR' | 'FATAL' | 'OFF';

export interface LambdaFunctionConfig {
  readonly runtime: string;
  readonly handler: string;
  readonly memorySize: number;
  readonly timeout: number;
}

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // Lambda
  readonly processFunction: LambdaFunctionConfig;
  readonly errorHandlerFunction: LambdaFunctionConfig;

  // SQS
  readonly sqsVisibilityTimeout: number;
  readonly sqsMessageRetentionPeriod: number;
  readonly sqsReceiveWaitTime: number;
  readonly sqsDlqMaxReceiveCount: number;

  // SNS
  readonly snsNotificationEmail: string;

  // StepFunctions
  readonly sfnLoggingLevel: LoggingLevel;
  readonly sfnIncludeExecutionData: boolean;
  readonly sfnEnableXRayTracing: boolean;
}
