import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: '000000000000',
  region: 'ap-northeast-1',

  // ECR
  ecrRepositoryName: 'helloworld',
  ecrImageTagMutability: 'MUTABLE',
  ecrEmptyOnDelete: true,
  ecrIsScanOnPush: false,
  ecrEncryptionType: 'AES256',
  ecrMaxImageCount: 5,

  // Lambda
  lambdaFunctionName: 'helloworld',
  lambdaImageTag: 'template',
  lambdaMemorySize: 128,
  lambdaTimeout: 900,

  // S3
  s3IsVersioningEnabled: false,
  s3IsEventBridgeEnabled: false,

  // CodeBuild
  codeBuildEnvironmentImage: 'aws/codebuild/standard:7.0',
  codeBuildEnvironmentType: 'LINUX_CONTAINER',
  codeBuildEnvironmentSpec: 'BUILD_GENERAL1_SMALL',

  // CodePipeline
  codePipelineReleaseImageTag: 'template',
};
