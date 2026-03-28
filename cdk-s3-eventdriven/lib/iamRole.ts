import * as cdk from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface IamRoleStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class IamRoleStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: IamRoleStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Lambda Execution Role
    const lambdaExecRole = new iam.Role(this, 'LambdaExec', {
      roleName: n.lambdaExecRoleName,
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
    });

    const policyStatements: iam.PolicyStatement[] = [
      new iam.PolicyStatement({
        sid: 'AllowS3GetObject',
        actions: ['s3:GetObject'],
        resources: [
          `arn:aws:s3:::${n.sourceBucketName(config.account, config.sourceBucketSuffix)}/*`,
        ],
      }),
      new iam.PolicyStatement({
        sid: 'AllowSqsSendMessage',
        actions: ['sqs:SendMessage'],
        resources: [
          n.queueArn(config.account, config.region, n.queueName),
        ],
      }),
      new iam.PolicyStatement({
        sid: 'AllowCloudWatchLogs',
        actions: ['logs:CreateLogGroup', 'logs:CreateLogStream', 'logs:PutLogEvents'],
        resources: ['*'],
      }),
    ];

    if (config.enableProcessedBucket) {
      policyStatements.push(
        new iam.PolicyStatement({
          sid: 'AllowS3PutProcessed',
          actions: ['s3:PutObject'],
          resources: [
            `arn:aws:s3:::${n.processedBucketName(config.account)}/*`,
          ],
        }),
      );
    }

    if (config.enableXRay) {
      policyStatements.push(
        new iam.PolicyStatement({
          sid: 'AllowXRay',
          actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords',
            'xray:GetSamplingRules',
            'xray:GetSamplingTargets',
          ],
          resources: ['*'],
        }),
      );
    }

    if (config.processingMode === 'sqs-lambda') {
      policyStatements.push(
        new iam.PolicyStatement({
          sid: 'AllowSqsConsume',
          actions: [
            'sqs:ReceiveMessage',
            'sqs:DeleteMessage',
            'sqs:GetQueueAttributes',
          ],
          resources: [
            n.queueArn(config.account, config.region, n.queueName),
          ],
        }),
      );
    }

    new iam.ManagedPolicy(this, 'LambdaExecPolicy', {
      managedPolicyName: n.lambdaExecPolicyName,
      roles: [lambdaExecRole],
      statements: policyStatements,
    });

    cdk.Tags.of(this).add('Name', `${n.prefix}-iam-role`);
    cdk.Tags.of(this).add('SystemName', n.sys);
    cdk.Tags.of(this).add('EnvType', config.envType);
  }
}
