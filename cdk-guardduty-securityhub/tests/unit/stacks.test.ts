import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { GuardDutyStack } from '../../lib/guardDuty';
import { SecurityHubStack } from '../../lib/securityHub';
import { ConfigStack } from '../../lib/config';
import { NotificationStack } from '../../lib/notification';
import { devConfig } from '../../config/dev';
import { EnvironmentConfig } from '../../config/types';

/** Override account with a valid numeric value for S3 bucket name validation */
const testConfig: EnvironmentConfig = {
  ...devConfig,
  account: '123456789012',
};

describe('GuardDutyStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new GuardDutyStack(app, 'TestGuardDuty', {
      config: devConfig,
      env: { account: devConfig.account, region: devConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates GuardDuty detector with enabled state', () => {
    template.hasResourceProperties('AWS::GuardDuty::Detector', {
      Enable: true,
      FindingPublishingFrequency: 'FIFTEEN_MINUTES',
    });
  });

  test('enables S3 data source', () => {
    template.hasResourceProperties('AWS::GuardDuty::Detector', {
      DataSources: {
        S3Logs: { Enable: true },
      },
    });
  });

  test('enables EKS audit logs', () => {
    template.hasResourceProperties('AWS::GuardDuty::Detector', {
      DataSources: {
        Kubernetes: {
          AuditLogs: { Enable: true },
        },
      },
    });
  });

  test('enables Malware protection', () => {
    template.hasResourceProperties('AWS::GuardDuty::Detector', {
      DataSources: {
        MalwareProtection: {
          ScanEc2InstanceWithFindings: {
            EbsVolumes: true,
          },
        },
      },
    });
  });

  test('enables RDS login events feature', () => {
    template.hasResourceProperties('AWS::GuardDuty::Detector', {
      Features: [
        {
          Name: 'RDS_LOGIN_EVENTS',
          Status: 'ENABLED',
        },
        {
          Name: 'LAMBDA_NETWORK_LOGS',
          Status: 'ENABLED',
        },
      ],
    });
  });

  test('detector count is 1', () => {
    template.resourceCountIs('AWS::GuardDuty::Detector', 1);
  });
});

describe('SecurityHubStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new SecurityHubStack(app, 'TestSecurityHub', {
      config: devConfig,
      env: { account: devConfig.account, region: devConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates Security Hub with auto-enable controls', () => {
    template.hasResourceProperties('AWS::SecurityHub::Hub', {
      AutoEnableControls: true,
      ControlFindingGenerator: 'SECURITY_CONTROL',
      EnableDefaultStandards: false,
    });
  });

  test('creates Foundational Best Practices standard', () => {
    template.hasResourceProperties('AWS::SecurityHub::Standard', {
      StandardsArn: `arn:aws:securityhub:${devConfig.region}::standards/aws-foundational-security-best-practices/v/1.0.0`,
    });
  });

  test('creates CIS Benchmark standard', () => {
    template.hasResourceProperties('AWS::SecurityHub::Standard', {
      StandardsArn: 'arn:aws:securityhub:::ruleset/cis-aws-foundations-benchmark/v/1.2.0',
    });
  });

  test('standard count is 2 when both enabled', () => {
    template.resourceCountIs('AWS::SecurityHub::Standard', 2);
  });

  test('does not create standards when disabled', () => {
    const disabledConfig: EnvironmentConfig = {
      ...devConfig,
      securityHub: {
        enableFoundationalBestPractices: false,
        enableCisBenchmark: false,
        autoEnableControls: false,
      },
    };
    const app = new cdk.App();
    const stack = new SecurityHubStack(app, 'TestSecurityHubDisabled', {
      config: disabledConfig,
      env: { account: disabledConfig.account, region: disabledConfig.region },
    });
    const disabledTemplate = Template.fromStack(stack);
    disabledTemplate.resourceCountIs('AWS::SecurityHub::Standard', 0);
  });
});

describe('ConfigStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new ConfigStack(app, 'TestConfig', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates Config Recorder with all resource types', () => {
    template.hasResourceProperties('AWS::Config::ConfigurationRecorder', {
      Name: 'gsh-dev-config-recorder',
      RecordingGroup: {
        AllSupported: true,
        IncludeGlobalResourceTypes: true,
      },
    });
  });

  test('creates Delivery Channel with correct frequency', () => {
    template.hasResourceProperties('AWS::Config::DeliveryChannel', {
      Name: 'gsh-dev-config-delivery-channel',
      ConfigSnapshotDeliveryProperties: {
        DeliveryFrequency: 'Six_Hours',
      },
    });
  });

  test('creates S3 bucket with encryption and public access blocked', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: `gsh-dev-config-bucket-${testConfig.account}`,
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    });
  });

  test('creates IAM role for Config Recorder', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'gsh-dev-iam-role-config-recorder',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: {
              Service: 'config.amazonaws.com',
            },
          },
        ],
      },
      ManagedPolicyArns: [
        {
          'Fn::Join': [
            '',
            [
              'arn:',
              { Ref: 'AWS::Partition' },
              ':iam::aws:policy/service-role/AWS_ConfigRole',
            ],
          ],
        },
      ],
    });
  });

  test('S3 bucket has lifecycle rule', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      LifecycleConfiguration: {
        Rules: [
          {
            Id: 'ExpireOldConfigSnapshots',
            Status: 'Enabled',
            ExpirationInDays: 365,
          },
        ],
      },
    });
  });

  test('resource counts', () => {
    template.resourceCountIs('AWS::Config::ConfigurationRecorder', 1);
    template.resourceCountIs('AWS::Config::DeliveryChannel', 1);
    template.resourceCountIs('AWS::S3::Bucket', 1);
    template.resourceCountIs('AWS::IAM::Role', 1);
  });
});

describe('NotificationStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new NotificationStack(app, 'TestNotification', {
      config: devConfig,
      env: { account: devConfig.account, region: devConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates SNS topic with correct name', () => {
    template.hasResourceProperties('AWS::SNS::Topic', {
      TopicName: 'gsh-dev-findings-topic',
    });
  });

  test('creates email subscription', () => {
    template.hasResourceProperties('AWS::SNS::Subscription', {
      Protocol: 'email',
      Endpoint: 'security-alerts@example.com',
    });
  });

  test('creates GuardDuty EventBridge rule', () => {
    template.hasResourceProperties('AWS::Events::Rule', {
      Name: 'gsh-dev-eventbridge-guardduty-findings',
      EventPattern: {
        source: ['aws.guardduty'],
        'detail-type': ['GuardDuty Finding'],
      },
    });
  });

  test('creates Security Hub EventBridge rule', () => {
    template.hasResourceProperties('AWS::Events::Rule', {
      Name: 'gsh-dev-eventbridge-securityhub-findings',
      EventPattern: {
        source: ['aws.securityhub'],
        'detail-type': ['Security Hub Findings - Imported'],
      },
    });
  });

  test('EventBridge rule count is 2', () => {
    template.resourceCountIs('AWS::Events::Rule', 2);
  });

  test('does not create Slack channel when disabled', () => {
    template.resourceCountIs('AWS::Chatbot::SlackChannelConfiguration', 0);
  });

  test('creates Slack channel when enabled', () => {
    const slackConfig: EnvironmentConfig = {
      ...devConfig,
      notification: {
        notificationEmail: 'test@example.com',
        enableSlackNotification: true,
        slackWorkspaceId: 'T111',
        slackChannelId: 'C222',
        minimumSeverity: 'HIGH',
      },
    };
    const app = new cdk.App();
    const stack = new NotificationStack(app, 'TestNotificationSlack', {
      config: slackConfig,
      env: { account: slackConfig.account, region: slackConfig.region },
    });
    const slackTemplate = Template.fromStack(stack);

    slackTemplate.hasResourceProperties('AWS::Chatbot::SlackChannelConfiguration', {
      ConfigurationName: 'gsh-dev-chatbot-slack',
      SlackWorkspaceId: 'T111',
      SlackChannelId: 'C222',
    });
  });

  test('SNS topic policy allows EventBridge', () => {
    template.hasResourceProperties('AWS::SNS::TopicPolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Sid: 'AllowEventBridgePublish',
            Effect: 'Allow',
            Principal: {
              Service: 'events.amazonaws.com',
            },
            Action: 'sns:Publish',
          }),
        ]),
      },
    });
  });
});
