export type EnvType = 'dev' | 'prod';

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // ECR
  readonly ecrRepositoryName: string;
  readonly ecrImageTagMutability: 'MUTABLE' | 'IMMUTABLE';
  readonly ecrEmptyOnDelete: boolean;
  readonly ecrIsScanOnPush: boolean;
  readonly ecrEncryptionType: 'AES256' | 'KMS';
  readonly ecrMaxImageCount: number;

  // Lambda
  readonly lambdaFunctionName: string;
  readonly lambdaImageTag: string;
  readonly lambdaMemorySize: number;
  readonly lambdaTimeout: number;

  // S3
  readonly s3IsVersioningEnabled: boolean;
  readonly s3IsEventBridgeEnabled: boolean;

  // CodeBuild
  readonly codeBuildEnvironmentImage: string;
  readonly codeBuildEnvironmentType: string;
  readonly codeBuildEnvironmentSpec: string;

  // CodePipeline
  readonly codePipelineReleaseImageTag: string;
}
