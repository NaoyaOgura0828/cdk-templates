import * as cdk from 'aws-cdk-lib';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface SqsStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class SqsStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: SqsStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Dead Letter Queue
    const dlq = new sqs.Queue(this, 'DeadLetterQueue', {
      queueName: n.dlqName,
      retentionPeriod: cdk.Duration.days(14),
    });

    // Main Event Queue
    const queue = new sqs.Queue(this, 'EventQueue', {
      queueName: n.queueName,
      visibilityTimeout: cdk.Duration.seconds(config.sqsVisibilityTimeout),
      retentionPeriod: cdk.Duration.seconds(config.sqsMessageRetentionPeriod),
      deadLetterQueue: {
        queue: dlq,
        maxReceiveCount: config.sqsDlqMaxReceiveCount,
      },
    });

    // Allow EventBridge to send messages to the queue
    queue.addToResourcePolicy(
      new iam.PolicyStatement({
        sid: 'AllowEventBridgeSendMessage',
        effect: iam.Effect.ALLOW,
        principals: [new iam.ServicePrincipal('events.amazonaws.com')],
        actions: ['sqs:SendMessage'],
        resources: [queue.queueArn],
        conditions: {
          ArnEquals: {
            'aws:SourceArn': `arn:aws:events:${config.region}:${config.account}:rule/${n.eventRuleName}`,
          },
        },
      }),
    );

    cdk.Tags.of(this).add('Name', `${n.prefix}-sqs`);
    cdk.Tags.of(this).add('SystemName', n.sys);
    cdk.Tags.of(this).add('EnvType', config.envType);
  }
}
