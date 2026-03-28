import * as cdk from 'aws-cdk-lib';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as snsSubscriptions from 'aws-cdk-lib/aws-sns-subscriptions';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as chatbot from 'aws-cdk-lib/aws-chatbot';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface NotificationStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class NotificationStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: NotificationStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);
    const notif = config.notification;

    // SNS Topic
    const topic = new sns.Topic(this, 'FindingsTopic', {
      topicName: n.snsTopicName,
    });

    cdk.Tags.of(topic).add('Name', n.snsTopicName);
    cdk.Tags.of(topic).add('SystemName', n.sys);
    cdk.Tags.of(topic).add('EnvType', config.envType);

    // Email Subscription
    topic.addSubscription(
      new snsSubscriptions.EmailSubscription(notif.notificationEmail),
    );

    // SNS Topic Policy to allow EventBridge to publish
    topic.addToResourcePolicy(
      new cdk.aws_iam.PolicyStatement({
        sid: 'AllowEventBridgePublish',
        effect: cdk.aws_iam.Effect.ALLOW,
        principals: [new cdk.aws_iam.ServicePrincipal('events.amazonaws.com')],
        actions: ['sns:Publish'],
        resources: [topic.topicArn],
      }),
    );

    // Severity mapping for EventBridge filter
    const severityLevels = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    const minIndex = severityLevels.indexOf(notif.minimumSeverity);
    const activeSeverities = severityLevels.slice(minIndex);

    // GuardDuty numeric severity mapping
    // LOW: 1.0-3.9, MEDIUM: 4.0-6.9, HIGH: 7.0-8.9, CRITICAL: 9.0-10.0 (not used in GD, but HIGH covers 7+)
    const guardDutySeverityFilter = minIndex <= 1
      ? [{ numeric: ['>=', 4.0] }]
      : [{ numeric: ['>=', 7.0] }];

    // EventBridge Rule: GuardDuty findings
    const guardDutyRule = new events.Rule(this, 'GuardDutyFindingsRule', {
      ruleName: n.guardDutyEventRuleName,
      description: `Route GuardDuty findings (${activeSeverities.join('/')}) to SNS`,
      eventPattern: {
        source: ['aws.guardduty'],
        detailType: ['GuardDuty Finding'],
        detail: {
          severity: guardDutySeverityFilter,
        },
      },
    });
    guardDutyRule.addTarget(new targets.SnsTopic(topic));

    // EventBridge Rule: Security Hub findings
    const securityHubRule = new events.Rule(this, 'SecurityHubFindingsRule', {
      ruleName: n.securityHubEventRuleName,
      description: `Route Security Hub findings (${activeSeverities.join('/')}) to SNS`,
      eventPattern: {
        source: ['aws.securityhub'],
        detailType: ['Security Hub Findings - Imported'],
        detail: {
          findings: {
            Severity: {
              Label: activeSeverities,
            },
          },
        },
      },
    });
    securityHubRule.addTarget(new targets.SnsTopic(topic));

    // Optional: Chatbot Slack notification
    if (notif.enableSlackNotification && notif.slackWorkspaceId && notif.slackChannelId) {
      new chatbot.SlackChannelConfiguration(this, 'SlackChannel', {
        slackChannelConfigurationName: n.chatbotSlackName,
        slackWorkspaceId: notif.slackWorkspaceId,
        slackChannelId: notif.slackChannelId,
        notificationTopics: [topic],
      });
    }
  }
}
