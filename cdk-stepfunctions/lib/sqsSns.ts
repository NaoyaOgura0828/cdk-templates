import * as cdk from 'aws-cdk-lib';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subscriptions from 'aws-cdk-lib/aws-sns-subscriptions';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface SqsSnsStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class SqsSnsStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: SqsSnsStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Dead Letter Queue
    const dlq = new sqs.Queue(this, 'DeadLetterQueue', {
      queueName: n.dlqName,
      retentionPeriod: cdk.Duration.seconds(config.sqsMessageRetentionPeriod),
    });
    cdk.Tags.of(dlq).add('Name', n.dlqName);
    cdk.Tags.of(dlq).add('SystemName', n.sys);
    cdk.Tags.of(dlq).add('EnvType', config.envType);

    // Main Queue
    const queue = new sqs.Queue(this, 'Queue', {
      queueName: n.queueName,
      visibilityTimeout: cdk.Duration.seconds(config.sqsVisibilityTimeout),
      retentionPeriod: cdk.Duration.seconds(config.sqsMessageRetentionPeriod),
      receiveMessageWaitTime: cdk.Duration.seconds(config.sqsReceiveWaitTime),
      deadLetterQueue: {
        queue: dlq,
        maxReceiveCount: config.sqsDlqMaxReceiveCount,
      },
    });
    cdk.Tags.of(queue).add('Name', n.queueName);
    cdk.Tags.of(queue).add('SystemName', n.sys);
    cdk.Tags.of(queue).add('EnvType', config.envType);

    // SNS Topic
    const topic = new sns.Topic(this, 'NotificationTopic', {
      topicName: n.topicName,
      displayName: n.topicName,
    });
    cdk.Tags.of(topic).add('Name', n.topicName);
    cdk.Tags.of(topic).add('SystemName', n.sys);
    cdk.Tags.of(topic).add('EnvType', config.envType);

    // SNS Email Subscription
    topic.addSubscription(
      new subscriptions.EmailSubscription(config.snsNotificationEmail),
    );
  }
}
