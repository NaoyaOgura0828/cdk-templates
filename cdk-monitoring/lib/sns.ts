import * as cdk from 'aws-cdk-lib';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subscriptions from 'aws-cdk-lib/aws-sns-subscriptions';
import * as chatbot from 'aws-cdk-lib/aws-chatbot';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface SnsStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class SnsStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: SnsStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // SNS Topic for alarm notifications
    const topic = new sns.Topic(this, 'AlarmTopic', {
      topicName: n.snsTopicName,
      displayName: `${n.prefix} Alarm Notifications`,
    });

    // Email subscription
    topic.addSubscription(
      new subscriptions.EmailSubscription(config.sns.notificationEmail),
    );

    // Optional: Chatbot Slack integration
    if (config.sns.enableSlackNotification
      && config.sns.slackWorkspaceId
      && config.sns.slackChannelId) {
      const chatbotRole = new iam.Role(this, 'ChatbotRole', {
        roleName: n.chatbotRoleName,
        assumedBy: new iam.ServicePrincipal('chatbot.amazonaws.com'),
        managedPolicies: [
          iam.ManagedPolicy.fromAwsManagedPolicyName('CloudWatchReadOnlyAccess'),
        ],
      });

      new chatbot.CfnSlackChannelConfiguration(this, 'SlackChannel', {
        configurationName: n.chatbotConfigName,
        iamRoleArn: chatbotRole.roleArn,
        slackWorkspaceId: config.sns.slackWorkspaceId,
        slackChannelId: config.sns.slackChannelId,
        snsTopicArns: [topic.topicArn],
        loggingLevel: 'ERROR',
      });
    }

    // Tags
    cdk.Tags.of(this).add('Name', n.snsTopicName);
    cdk.Tags.of(this).add('SystemName', n.sys);
    cdk.Tags.of(this).add('EnvType', config.envType);
  }
}
