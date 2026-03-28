import { EnvType } from './types';

const SYS = 's3ev';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,

    // IAM
    lambdaExecRoleName: `${p}-iam-role-lambda-exec`,
    lambdaExecPolicyName: `${p}-iam-policy-lambda-exec`,

    // S3
    sourceBucketName: (account: string, suffix: string) =>
      `${p}-s3-source-${suffix}-${account}`,
    processedBucketName: (account: string) =>
      `${p}-s3-processed-${account}`,

    // SQS
    queueName: `${p}-sqs-event-queue`,
    dlqName: `${p}-sqs-event-dlq`,

    // EventBridge
    eventRuleName: `${p}-eventbridge-s3-object-created`,

    // Lambda
    functionName: `${p}-lambda-s3-processor`,
    logGroupName: `/aws/lambda/${p}-lambda-s3-processor`,

    // ARN helpers
    roleArn: (account: string, roleName: string) =>
      `arn:aws:iam::${account}:role/${roleName}`,
    queueArn: (account: string, region: string, queueName: string) =>
      `arn:aws:sqs:${region}:${account}:${queueName}`,
    functionArn: (account: string, region: string, functionName: string) =>
      `arn:aws:lambda:${region}:${account}:function:${functionName}`,
  };
}
