import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { NetworkStack } from '../../lib/network';
import { IamRoleStack } from '../../lib/iamRole';
import { CloudWatchLogsStack } from '../../lib/cloudWatchLogs';
import { devConfig } from '../../config/dev';
import { EnvironmentConfig } from '../../config/types';

const testConfig: EnvironmentConfig = {
  ...devConfig,
  account: '123456789012',
  region: 'ap-northeast-1',
};

describe('NetworkStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetworkStack', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates VPC', () => {
    template.hasResourceProperties('AWS::EC2::VPC', {
      CidrBlock: '10.0.0.0/16',
      EnableDnsSupport: true,
      EnableDnsHostnames: true,
      InstanceTenancy: 'default',
    });
  });

  test('creates public subnets in 1a and 1d', () => {
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.1.0/24',
      AvailabilityZone: 'ap-northeast-1a',
      MapPublicIpOnLaunch: true,
    });
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.2.0/24',
      AvailabilityZone: 'ap-northeast-1d',
      MapPublicIpOnLaunch: true,
    });
  });

  test('creates private subnets in 1a and 1d', () => {
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.10.0/24',
      AvailabilityZone: 'ap-northeast-1a',
      MapPublicIpOnLaunch: false,
    });
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.20.0/24',
      AvailabilityZone: 'ap-northeast-1d',
      MapPublicIpOnLaunch: false,
    });
  });

  test('creates Internet Gateway', () => {
    template.resourceCountIs('AWS::EC2::InternetGateway', 1);
    template.resourceCountIs('AWS::EC2::VPCGatewayAttachment', 1);
  });

  test('creates IGW route table with gateway association', () => {
    template.resourceCountIs('AWS::EC2::GatewayRouteTableAssociation', 1);
  });

  test('creates per-AZ public route tables', () => {
    template.hasResourceProperties('AWS::EC2::RouteTable', {
      Tags: Match.arrayWith([
        { Key: 'Name', Value: 'template-dev-routetable-public-1a' },
      ]),
    });
    template.hasResourceProperties('AWS::EC2::RouteTable', {
      Tags: Match.arrayWith([
        { Key: 'Name', Value: 'template-dev-routetable-public-1d' },
      ]),
    });
  });

  test('creates private route tables', () => {
    template.hasResourceProperties('AWS::EC2::RouteTable', {
      Tags: Match.arrayWith([
        { Key: 'Name', Value: 'template-dev-routetable-private-1a' },
      ]),
    });
    template.hasResourceProperties('AWS::EC2::RouteTable', {
      Tags: Match.arrayWith([
        { Key: 'Name', Value: 'template-dev-routetable-private-1d' },
      ]),
    });
  });

  test('creates private-to-IGW routes for firewall return traffic', () => {
    template.hasResourceProperties('AWS::EC2::Route', {
      DestinationCidrBlock: '0.0.0.0/0',
    });
  });

  test('creates 4 subnet route table associations', () => {
    template.resourceCountIs('AWS::EC2::SubnetRouteTableAssociation', 4);
  });

  test('creates VPC FlowLog', () => {
    template.hasResourceProperties('AWS::EC2::FlowLog', {
      ResourceType: 'VPC',
      TrafficType: 'ALL',
      MaxAggregationInterval: 600,
      LogDestinationType: 'cloud-watch-logs',
      LogGroupName: '/aws/vpc/template-dev-vpc',
    });
  });

  test('does not create NAT Gateway when isCreateNatGateway is false', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 0);
    template.resourceCountIs('AWS::EC2::EIP', 0);
  });
});

describe('NetworkStack without VPC FlowLog', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const noFlowLogConfig: EnvironmentConfig = { ...testConfig, isEnabledVpcFlowLog: false };
    const stack = new NetworkStack(app, 'TestNetworkNoFlowLogStack', {
      config: noFlowLogConfig,
      env: { account: noFlowLogConfig.account, region: noFlowLogConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('does not create VPC FlowLog when isEnabledVpcFlowLog is false', () => {
    template.resourceCountIs('AWS::EC2::FlowLog', 0);
  });
});

describe('NetworkStack with NAT Gateway', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const natConfig: EnvironmentConfig = {
      ...testConfig,
      isCreateNatGateway: true,
    };
    const stack = new NetworkStack(app, 'TestNetworkNatStack', {
      config: natConfig,
      env: { account: natConfig.account, region: natConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates NAT Gateways when isCreateNatGateway is true', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 2);
  });

  test('creates EIPs for NAT Gateways', () => {
    template.resourceCountIs('AWS::EC2::EIP', 2);
  });

  test('creates NAT Gateway routes for private subnets', () => {
    // 2 private-to-IGW routes + 2 NAT GW routes = 4 routes total
    template.resourceCountIs('AWS::EC2::Route', 4);
  });
});

describe('IamRoleStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new IamRoleStack(app, 'TestIamRoleStack', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates VPC FlowLog role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-vpc-flowlog',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: {
              Service: 'vpc-flow-logs.amazonaws.com',
            },
          },
        ],
      },
    });
  });

  test('creates VPC FlowLog managed policy', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'template-dev-iam-policy-vpc-flowlog',
      PolicyDocument: {
        Statement: [
          {
            Sid: 'AllowCloudWatchLogs',
            Effect: 'Allow',
            Action: [
              'logs:CreateLogGroup',
              'logs:CreateLogStream',
              'logs:DescribeLogGroups',
              'logs:DescribeLogStreams',
              'logs:PutLogEvents',
            ],
            Resource: '*',
          },
        ],
      },
    });
  });
});

describe('CloudWatchLogsStack', () => {
  test('creates log group with retention', () => {
    const app = new cdk.App();
    const stack = new CloudWatchLogsStack(app, 'TestCloudWatchLogsStack', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::Logs::LogGroup', {
      LogGroupName: '/aws/networkfirewall/template-dev-networkfirewall-firewall-alert',
      RetentionInDays: 1,
    });
  });

  test('creates log group without retention when undefined', () => {
    const app = new cdk.App();
    const noRetentionConfig: EnvironmentConfig = {
      ...testConfig,
      logRetentionInDays: undefined,
    };
    const stack = new CloudWatchLogsStack(app, 'TestCloudWatchLogsNoRetentionStack', {
      config: noRetentionConfig,
      env: { account: noRetentionConfig.account, region: noRetentionConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::Logs::LogGroup', {
      LogGroupName: '/aws/networkfirewall/template-dev-networkfirewall-firewall-alert',
    });
    // Verify no RetentionInDays is set
    const logGroups = template.findResources('AWS::Logs::LogGroup');
    const logGroupKey = Object.keys(logGroups)[0];
    expect(logGroups[logGroupKey].Properties).not.toHaveProperty('RetentionInDays');
  });
});
