import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: '000000000000',
  region: 'ap-northeast-1',

  // ECR
  ecrRepositoryName: 'helloworld',
  ecrImageTagMutability: 'IMMUTABLE',
  ecrEmptyOnDelete: false,
  ecrIsScanOnPush: true,
  ecrEncryptionType: 'AES256',
  ecrMaxImageCount: 10,

  // Lambda
  lambdaFunctionName: 'helloworld',
  lambdaImageTag: 'template',
  lambdaMemorySize: 256,
  lambdaTimeout: 900,

  // S3
  s3IsVersioningEnabled: true,
  s3IsEventBridgeEnabled: false,

  // CodeBuild
  codeBuildEnvironmentImage: 'aws/codebuild/standard:7.0',
  codeBuildEnvironmentType: 'LINUX_CONTAINER',
  codeBuildEnvironmentSpec: 'BUILD_GENERAL1_SMALL',

  // CodePipeline
  codePipelineReleaseImageTag: 'template',
};
