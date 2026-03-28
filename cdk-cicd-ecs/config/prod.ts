import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: '000000000000',
  region: 'ap-northeast-1',

  // ECR
  ecrRepositoryName: 'my-app',
  ecrImageTagMutability: 'IMMUTABLE',
  ecrEmptyOnDelete: false,
  ecrMaxImageCount: 10,

  // CodeBuild
  codeBuildEnvironmentImage: 'aws/codebuild/amazonlinux2-x86_64-standard:5.0',
  codeBuildComputeType: 'BUILD_GENERAL1_SMALL',

  // CodePipeline
  gitHubConnectionArn: 'arn:aws:codeconnections:ap-northeast-1:000000000000:connection/xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
  gitHubFullRepositoryId: 'your-org/your-repo',
  gitHubBranchName: 'main',

  // ECS (deploy references)
  ecsClusterName: 'my-cluster',
  ecsServiceName: 'my-service',
  ecsContainerName: 'my-app',
  ecsContainerPort: 80,

  // CodeDeploy
  codeDeployDeploymentConfigName: 'CodeDeployDefault.ECSCanary10Percent5Minutes',
  codeDeployTerminationWaitTimeInMinutes: 30,

  // ALB (deploy references)
  albListenerArn: 'arn:aws:elasticloadbalancing:ap-northeast-1:000000000000:listener/app/my-alb/xxxx/xxxx',
  albTestListenerArn: 'arn:aws:elasticloadbalancing:ap-northeast-1:000000000000:listener/app/my-alb/xxxx/yyyy',
  albTargetGroup1Name: 'my-tg-1',
  albTargetGroup2Name: 'my-tg-2',
};
