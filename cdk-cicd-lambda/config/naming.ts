import { EnvType } from './types';

const SYS = 'template';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,

    // IAM
    codeBuildRoleName: `${p}-iam-role-codebuild`,
    codeBuildPolicyName: `${p}-iam-policy-codebuild`,
    codePipelineRoleName: `${p}-iam-role-codepipeline`,
    codePipelinePolicyName: `${p}-iam-policy-codepipeline`,
    eventBridgeCodePipelineRoleName: `${p}-iam-role-eventbridge-codepipeline`,
    eventBridgeCodePipelinePolicyName: `${p}-iam-policy-eventbridge-codepipeline`,
    lambdaExecutionRoleName: `${p}-iam-role-lambda-helloworld`,
    lambdaExecutionPolicyName: `${p}-iam-policy-lambda-helloworld`,

    // ECR
    ecrRepositoryName: (repoName: string) => repoName,

    // Lambda
    lambdaFunctionName: `${p}-lambda-helloworld`,

    // S3
    artifactBucketName: (account: string, region: string) =>
      `${p}-s3-artifact-${account}-${region}`,

    // CodeBuild
    codeBuildProjectName: `${p}-codebuild-lambda-helloworld`,
    codeBuildLogGroupName: `/aws/codebuild/${p}-codebuild-lambda-helloworld`,

    // CodePipeline
    codePipelineName: `${p}-codepipeline-lambda-helloworld`,

    // EventBridge
    eventBridgeRuleName: `${p}-eventbridge-codepipeline-helloworld`,

    // Utility
    roleArn: (account: string, roleName: string) =>
      `arn:aws:iam::${account}:role/${roleName}`,
    ecrRepoUri: (account: string, region: string, repoName: string) =>
      `${account}.dkr.ecr.${region}.amazonaws.com/${repoName}`,
  };
}
