export type EnvType = 'dev' | 'prod';

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // ECR
  readonly ecrRepositoryName: string;
  readonly ecrImageTagMutability: 'MUTABLE' | 'IMMUTABLE';
  readonly ecrEmptyOnDelete: boolean;
  readonly ecrMaxImageCount: number;

  // CodeBuild
  readonly codeBuildEnvironmentImage: string;
  readonly codeBuildComputeType: string;

  // CodePipeline
  readonly gitHubConnectionArn: string;
  readonly gitHubFullRepositoryId: string;
  readonly gitHubBranchName: string;

  // ECS (deploy references)
  readonly ecsClusterName: string;
  readonly ecsServiceName: string;
  readonly ecsContainerName: string;
  readonly ecsContainerPort: number;

  // CodeDeploy
  readonly codeDeployDeploymentConfigName: string;
  readonly codeDeployTerminationWaitTimeInMinutes: number;

  // ALB (deploy references)
  readonly albListenerArn: string;
  readonly albTestListenerArn: string;
  readonly albTargetGroup1Name: string;
  readonly albTargetGroup2Name: string;
}
