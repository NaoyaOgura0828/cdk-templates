import * as cdk from 'aws-cdk-lib';
import * as events from 'aws-cdk-lib/aws-events';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface EventDrivenStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class EventDrivenStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: EventDrivenStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    const lambdaRoleArn = n.roleArn(this.account, n.lambdaExecRoleName);
    const sourceBucketName = n.sourceBucketName(config.account, config.sourceBucketSuffix);
    const queueArn = n.queueArn(config.account, config.region, n.queueName);

    // CloudWatch Log Group for Lambda
    new logs.LogGroup(this, 'LambdaLogGroup', {
      logGroupName: n.logGroupName,
      retention: logs.RetentionDays.ONE_MONTH,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    // Lambda Function (L1 CfnFunction)
    const environmentVariables: Record<string, string> = {
      SOURCE_BUCKET: sourceBucketName,
      QUEUE_URL: `https://sqs.${config.region}.amazonaws.com/${config.account}/${n.queueName}`,
    };
    if (config.enableProcessedBucket) {
      environmentVariables['PROCESSED_BUCKET'] = n.processedBucketName(config.account);
    }

    const tracingConfig = config.enableXRay
      ? { mode: 'Active' }
      : undefined;

    const cfnFunction = new lambda.CfnFunction(this, 'ProcessorFunction', {
      functionName: n.functionName,
      runtime: config.lambdaRuntime,
      handler: config.lambdaHandler,
      role: lambdaRoleArn,
      memorySize: config.lambdaMemorySize,
      timeout: config.lambdaTimeout,
      code: {
        zipFile: [
          'exports.handler = async (event) => {',
          '  console.log("Event:", JSON.stringify(event, null, 2));',
          '  return { statusCode: 200, body: "OK" };',
          '};',
        ].join('\n'),
      },
      environment: {
        variables: environmentVariables,
      },
      tracingConfig,
      tags: [
        { key: 'Name', value: n.functionName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    const functionArn = n.functionArn(config.account, config.region, n.functionName);

    // EventBridge Rule (L1 CfnRule) - S3 Object Created
    const eventPattern: Record<string, unknown> = {
      source: ['aws.s3'],
      'detail-type': ['Object Created'],
      detail: {
        bucket: { name: [sourceBucketName] },
        object: {
          key: [
            { prefix: config.eventPrefix },
            { suffix: config.eventSuffix },
          ],
        },
      },
    };

    if (config.processingMode === 'lambda-direct') {
      // Direct Lambda invocation target
      new events.CfnRule(this, 'S3ObjectCreatedRule', {
        name: n.eventRuleName,
        description: 'Triggers Lambda on S3 object creation',
        state: 'ENABLED',
        eventPattern,
        targets: [
          {
            id: 'LambdaTarget',
            arn: functionArn,
          },
        ],
      });

      // Permission for EventBridge to invoke Lambda
      new lambda.CfnPermission(this, 'EventBridgeInvokeLambda', {
        action: 'lambda:InvokeFunction',
        functionName: n.functionName,
        principal: 'events.amazonaws.com',
        sourceArn: `arn:aws:events:${config.region}:${config.account}:rule/${n.eventRuleName}`,
      });
    } else {
      // SQS target
      new events.CfnRule(this, 'S3ObjectCreatedRule', {
        name: n.eventRuleName,
        description: 'Sends S3 object creation events to SQS',
        state: 'ENABLED',
        eventPattern,
        targets: [
          {
            id: 'SqsTarget',
            arn: queueArn,
          },
        ],
      });

      // Lambda Event Source Mapping (polls from SQS)
      new lambda.CfnEventSourceMapping(this, 'SqsEventSourceMapping', {
        eventSourceArn: queueArn,
        functionName: cfnFunction.ref,
        batchSize: config.lambdaBatchSize,
        enabled: true,
      });
    }

    cdk.Tags.of(this).add('Name', `${n.prefix}-event-driven`);
    cdk.Tags.of(this).add('SystemName', n.sys);
    cdk.Tags.of(this).add('EnvType', config.envType);
  }
}
