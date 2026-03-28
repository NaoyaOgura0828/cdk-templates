import { EnvType } from './types';

const SYS = 'template';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,

    // IAM
    sfnExecutionRoleName: `${p}-iam-role-sfn-execution`,
    sfnExecutionPolicyName: `${p}-iam-policy-sfn-execution`,
    lambdaProcessRoleName: `${p}-iam-role-lambda-process`,
    lambdaProcessPolicyName: `${p}-iam-policy-lambda-process`,
    lambdaErrorHandlerRoleName: `${p}-iam-role-lambda-error-handler`,
    lambdaErrorHandlerPolicyName: `${p}-iam-policy-lambda-error-handler`,

    // Lambda
    processFunctionName: `${p}-lambda-process`,
    errorHandlerFunctionName: `${p}-lambda-error-handler`,

    // SQS
    queueName: `${p}-sqs-queue`,
    dlqName: `${p}-sqs-dlq`,

    // SNS
    topicName: `${p}-sns-notification`,

    // StepFunctions
    stateMachineName: `${p}-sfn-state-machine`,
    sfnLogGroupName: `/aws/vendedlogs/states/${p}-sfn-state-machine`,

    // Utility
    roleArn: (account: string, roleName: string) =>
      `arn:aws:iam::${account}:role/${roleName}`,
    lambdaArn: (account: string, region: string, functionName: string) =>
      `arn:aws:lambda:${region}:${account}:function:${functionName}`,
    queueArn: (account: string, region: string, queueName: string) =>
      `arn:aws:sqs:${region}:${account}:${queueName}`,
    queueUrl: (account: string, region: string, queueName: string) =>
      `https://sqs.${region}.amazonaws.com/${account}/${queueName}`,
    topicArn: (account: string, region: string, topicName: string) =>
      `arn:aws:sns:${region}:${account}:${topicName}`,
    logGroupArn: (account: string, region: string, logGroupName: string) =>
      `arn:aws:logs:${region}:${account}:log-group:${logGroupName}:*`,
  };
}
