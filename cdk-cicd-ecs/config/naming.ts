import { EnvType } from './types';

const SYS = 'template';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,

    // IAM
    codePipelineRoleName: `${p}-iam-role-codepipeline`,
    codePipelinePolicyName: `${p}-iam-policy-codepipeline`,
    codeBuildImagePushRoleName: `${p}-iam-role-codebuild-image-push`,
    codeBuildImagePushPolicyName: `${p}-iam-policy-codebuild-image-push`,
    codeBuildCdkDeployRoleName: `${p}-iam-role-codebuild-cdk-deploy`,
    codeBuildCdkDeployPolicyName: `${p}-iam-policy-codebuild-cdk-deploy`,
    codeDeployRoleName: `${p}-iam-role-codedeploy`,
    codeDeployPolicyName: `${p}-iam-policy-codedeploy`,

    // ECR
    ecrRepositoryName: (repoName: string) => repoName,

    // S3
    artifactBucketName: (account: string) =>
      `${p}-s3-artifact-${account}`,

    // CodeBuild
    imagePushProjectName: `${p}-codebuild-image-push`,

    // CodeDeploy
    codeDeployAppName: `${p}-codedeploy-app`,
    codeDeployGroupName: `${p}-codedeploy-deployment-group`,

    // CodePipeline
    codePipelineName: `${p}-codepipeline`,

    // Utility
    roleArn: (account: string, roleName: string) =>
      `arn:aws:iam::${account}:role/${roleName}`,
    ecrRepoUri: (account: string, region: string, repoName: string) =>
      `${account}.dkr.ecr.${region}.amazonaws.com/${repoName}`,
  };
}
