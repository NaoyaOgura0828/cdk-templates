import { EnvType } from './types';

const SYS = 'cognito';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,

    // IAM
    lambdaTriggerRoleName: `${p}-iam-role-lambda-cognito-trigger`,
    lambdaTriggerPolicyName: `${p}-iam-policy-lambda-cognito-trigger`,

    // Cognito
    userPoolName: `${p}-user-pool`,
    userPoolClientName: `${p}-user-pool-client`,
    userPoolDomainPrefix: (domainPrefix: string) => domainPrefix,
    resourceServerIdentifier: `${p}-resource-server`,

    // Lambda
    preSignUpFunctionName: `${p}-lambda-pre-sign-up`,
    postConfirmationFunctionName: `${p}-lambda-post-confirmation`,
    customMessageFunctionName: `${p}-lambda-custom-message`,
    preSignUpLogGroup: `/aws/lambda/${p}-lambda-pre-sign-up`,
    postConfirmationLogGroup: `/aws/lambda/${p}-lambda-post-confirmation`,
    customMessageLogGroup: `/aws/lambda/${p}-lambda-custom-message`,

    // Cross-stack references
    lambdaTriggerRoleArn: (account: string) =>
      `arn:aws:iam::${account}:role/${p}-iam-role-lambda-cognito-trigger`,
    preSignUpFunctionArn: (account: string, region: string) =>
      `arn:aws:lambda:${region}:${account}:function:${p}-lambda-pre-sign-up`,
    postConfirmationFunctionArn: (account: string, region: string) =>
      `arn:aws:lambda:${region}:${account}:function:${p}-lambda-post-confirmation`,
    customMessageFunctionArn: (account: string, region: string) =>
      `arn:aws:lambda:${region}:${account}:function:${p}-lambda-custom-message`,
  };
}
