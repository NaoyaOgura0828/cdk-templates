import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { SnsStack } from '../../lib/sns';
import { AlarmStack } from '../../lib/alarm';
import { DashboardStack } from '../../lib/dashboard';
import { devConfig } from '../../config/dev';
import { EnvironmentConfig } from '../../config/types';

describe('SnsStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new SnsStack(app, 'TestSns', {
      config: devConfig,
      env: { account: devConfig.account, region: devConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates SNS topic with correct name', () => {
    template.hasResourceProperties('AWS::SNS::Topic', {
      TopicName: 'mon-dev-alarm-topic',
    });
  });

  test('creates email subscription', () => {
    template.hasResourceProperties('AWS::SNS::Subscription', {
      Protocol: 'email',
      Endpoint: 'dev-alerts@example.com',
    });
  });

  test('does not create Slack channel when disabled', () => {
    template.resourceCountIs('AWS::Chatbot::SlackChannelConfiguration', 0);
  });

  test('creates Slack channel when enabled', () => {
    const slackConfig: EnvironmentConfig = {
      ...devConfig,
      sns: {
        notificationEmail: 'test@example.com',
        enableSlackNotification: true,
        slackWorkspaceId: 'T111',
        slackChannelId: 'C222',
      },
    };
    const app = new cdk.App();
    const stack = new SnsStack(app, 'TestSnsSlack', {
      config: slackConfig,
      env: { account: slackConfig.account, region: slackConfig.region },
    });
    const slackTemplate = Template.fromStack(stack);

    slackTemplate.hasResourceProperties('AWS::Chatbot::SlackChannelConfiguration', {
      ConfigurationName: 'mon-dev-chatbot-slack',
      SlackWorkspaceId: 'T111',
      SlackChannelId: 'C222',
    });
  });
});

describe('AlarmStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new AlarmStack(app, 'TestAlarm', {
      config: devConfig,
      env: { account: devConfig.account, region: devConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates EC2 CPU alarm', () => {
    template.hasResourceProperties('AWS::CloudWatch::Alarm', {
      AlarmName: 'mon-dev-alarm-ec2-cpu-utilization',
      Namespace: 'AWS/EC2',
      MetricName: 'CPUUtilization',
      Threshold: 80,
      EvaluationPeriods: 3,
      Period: 300,
      ComparisonOperator: 'GreaterThanOrEqualToThreshold',
    });
  });

  test('creates RDS CPU alarm', () => {
    template.hasResourceProperties('AWS::CloudWatch::Alarm', {
      AlarmName: 'mon-dev-alarm-rds-cpu-utilization',
      Namespace: 'AWS/RDS',
      MetricName: 'CPUUtilization',
      Threshold: 80,
    });
  });

  test('creates ALB 5XX alarm', () => {
    template.hasResourceProperties('AWS::CloudWatch::Alarm', {
      AlarmName: 'mon-dev-alarm-alb-5xx-error',
      Namespace: 'AWS/ApplicationELB',
      MetricName: 'HTTPCode_ELB_5XX_Count',
      Threshold: 10,
      Statistic: 'Sum',
    });
  });

  test('creates ALB response time alarm', () => {
    template.hasResourceProperties('AWS::CloudWatch::Alarm', {
      AlarmName: 'mon-dev-alarm-alb-response-time',
      Namespace: 'AWS/ApplicationELB',
      MetricName: 'TargetResponseTime',
      Threshold: 3,
    });
  });

  test('creates ECS CPU alarm', () => {
    template.hasResourceProperties('AWS::CloudWatch::Alarm', {
      AlarmName: 'mon-dev-alarm-ecs-cpu-utilization',
      Namespace: 'AWS/ECS',
      MetricName: 'CPUUtilization',
      Threshold: 80,
    });
  });

  test('creates ECS memory alarm', () => {
    template.hasResourceProperties('AWS::CloudWatch::Alarm', {
      AlarmName: 'mon-dev-alarm-ecs-memory-utilization',
      Namespace: 'AWS/ECS',
      MetricName: 'MemoryUtilization',
      Threshold: 80,
    });
  });

  test('creates Lambda error alarm', () => {
    template.hasResourceProperties('AWS::CloudWatch::Alarm', {
      AlarmName: 'mon-dev-alarm-lambda-error-count',
      Namespace: 'AWS/Lambda',
      MetricName: 'Errors',
      Threshold: 5,
      Statistic: 'Sum',
    });
  });

  test('creates Lambda duration alarm', () => {
    template.hasResourceProperties('AWS::CloudWatch::Alarm', {
      AlarmName: 'mon-dev-alarm-lambda-duration',
      Namespace: 'AWS/Lambda',
      MetricName: 'Duration',
      Threshold: 10000,
    });
  });

  test('all alarms reference SNS topic ARN', () => {
    const alarms = template.findResources('AWS::CloudWatch::Alarm');
    const expectedArn = 'arn:aws:sns:ap-northeast-1:PLACEHOLDER:mon-dev-alarm-topic';

    for (const [, resource] of Object.entries(alarms)) {
      const props = resource.Properties;
      expect(props.AlarmActions).toContain(expectedArn);
      expect(props.OKActions).toContain(expectedArn);
    }
  });

  test('total alarm count is 8', () => {
    template.resourceCountIs('AWS::CloudWatch::Alarm', 8);
  });

  test('skips disabled alarms', () => {
    const disabledConfig: EnvironmentConfig = {
      ...devConfig,
      alarm: {
        ...devConfig.alarm,
        ec2: { ...devConfig.alarm.ec2, enabled: false },
        lambda: { ...devConfig.alarm.lambda, enabled: false },
      },
    };
    const app = new cdk.App();
    const stack = new AlarmStack(app, 'TestAlarmDisabled', {
      config: disabledConfig,
      env: { account: disabledConfig.account, region: disabledConfig.region },
    });
    const disabledTemplate = Template.fromStack(stack);
    // EC2(1) + Lambda(2) disabled = 8 - 3 = 5
    disabledTemplate.resourceCountIs('AWS::CloudWatch::Alarm', 5);
  });
});

describe('DashboardStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new DashboardStack(app, 'TestDashboard', {
      config: devConfig,
      env: { account: devConfig.account, region: devConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates CloudWatch dashboard', () => {
    template.resourceCountIs('AWS::CloudWatch::Dashboard', 1);
  });

  test('dashboard has correct name', () => {
    template.hasResourceProperties('AWS::CloudWatch::Dashboard', {
      DashboardName: 'mon-dev-dashboard',
    });
  });

  test('dashboard body contains all widget namespaces', () => {
    const dashboards = template.findResources('AWS::CloudWatch::Dashboard');
    const dashboardResource = Object.values(dashboards)[0];
    const body = JSON.parse(dashboardResource.Properties.DashboardBody);

    expect(body.widgets).toHaveLength(5);

    const namespaces = body.widgets.map(
      (w: { properties: { title: string } }) => w.properties.title,
    );
    expect(namespaces).toContain('AWS/EC2 Metrics');
    expect(namespaces).toContain('AWS/ECS Metrics');
    expect(namespaces).toContain('AWS/ApplicationELB Metrics');
    expect(namespaces).toContain('AWS/RDS Metrics');
    expect(namespaces).toContain('AWS/Lambda Metrics');
  });

  test('EC2 widget contains expected metrics', () => {
    const dashboards = template.findResources('AWS::CloudWatch::Dashboard');
    const dashboardResource = Object.values(dashboards)[0];
    const body = JSON.parse(dashboardResource.Properties.DashboardBody);

    const ec2Widget = body.widgets.find(
      (w: { properties: { title: string } }) => w.properties.title === 'AWS/EC2 Metrics',
    );
    const metricNames = ec2Widget.properties.metrics.map(
      (m: string[]) => m[1],
    );
    expect(metricNames).toContain('CPUUtilization');
    expect(metricNames).toContain('NetworkIn');
    expect(metricNames).toContain('NetworkOut');
  });
});
