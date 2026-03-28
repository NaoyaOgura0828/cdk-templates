import { EnvType } from './types';

const SYS = 'template';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,

    // IAM
    lambdaExecutionRoleName: `${p}-iam-role-lambda-execution`,
    lambdaExecutionPolicyName: `${p}-iam-policy-lambda-execution`,
    apiGatewayCloudWatchRoleName: `${p}-iam-role-apigw-cloudwatch`,
    apiGatewayCloudWatchPolicyName: `${p}-iam-policy-apigw-cloudwatch`,

    // Lambda
    lambdaFunctionName: (name: string) => `${p}-lambda-${name}`,
    lambdaLogGroupName: (name: string) => `/aws/lambda/${p}-lambda-${name}`,

    // API Gateway
    restApiName: `${p}-apigw-rest-api`,
    stageName: (name: string) => name,
    usagePlanName: `${p}-apigw-usage-plan`,
    apiKeyName: `${p}-apigw-api-key`,

    // WAF
    webAclName: `${p}-waf-web-acl`,

    // Utility
    roleArn: (account: string, roleName: string) =>
      `arn:aws:iam::${account}:role/${roleName}`,
  };
}
