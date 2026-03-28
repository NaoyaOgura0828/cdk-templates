import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { NetworkStack } from '../../lib/network';
import { IamRoleStack } from '../../lib/iamRole';
import { devConfig } from '../../config/dev';
import { EnvironmentConfig } from '../../config/types';

const testConfig: EnvironmentConfig = {
  ...devConfig,
  account: '123456789012',
  region: 'ap-northeast-1',
};

// ---------- NetworkStack ----------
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

  test('creates Internet Gateway with attachment', () => {
    template.resourceCountIs('AWS::EC2::InternetGateway', 1);
    template.resourceCountIs('AWS::EC2::VPCGatewayAttachment', 1);
  });

  test('creates 4 route tables (2 public + 2 private)', () => {
    template.resourceCountIs('AWS::EC2::RouteTable', 4);
  });

  test('creates public route tables with IGW routes', () => {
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

  test('creates 4 subnet route table associations', () => {
    template.resourceCountIs('AWS::EC2::SubnetRouteTableAssociation', 4);
  });

  test('does not create NAT Gateway when isCreateNatGateway is false', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 0);
    template.resourceCountIs('AWS::EC2::EIP', 0);
  });

  test('creates VPC Flow Log when isEnabledVpcFlowLog is true', () => {
    template.hasResourceProperties('AWS::EC2::FlowLog', {
      ResourceType: 'VPC',
      TrafficType: 'ALL',
      LogDestinationType: 'cloud-watch-logs',
    });
  });

  test('creates CloudWatch Log Group for Flow Log', () => {
    template.hasResourceProperties('AWS::Logs::LogGroup', {
      LogGroupName: '/aws/vpc/template-dev-flowlog',
      RetentionInDays: 30,
    });
  });
});

// ---------- NetworkStack with NAT Gateway ----------
describe('NetworkStack with NAT Gateway', () => {
  let template: Template;

  beforeAll(() => {
    const natConfig: EnvironmentConfig = {
      ...testConfig,
      network: {
        ...testConfig.network,
        isCreateNatGateway: true,
      },
    };
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetworkNatStack', {
      config: natConfig,
      env: { account: natConfig.account, region: natConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates NAT Gateway and EIP', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 1);
    template.resourceCountIs('AWS::EC2::EIP', 1);
  });

  test('creates private routes to NAT Gateway', () => {
    // 2 public IGW routes + 2 private NAT routes = 4 routes
    template.resourceCountIs('AWS::EC2::Route', 4);
  });
});

// ---------- NetworkStack without Flow Log ----------
describe('NetworkStack without Flow Log', () => {
  let template: Template;

  beforeAll(() => {
    const noFlowLogConfig: EnvironmentConfig = {
      ...testConfig,
      network: {
        ...testConfig.network,
        isEnabledVpcFlowLog: false,
      },
    };
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetworkNoFlowLogStack', {
      config: noFlowLogConfig,
      env: { account: noFlowLogConfig.account, region: noFlowLogConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('does not create VPC Flow Log', () => {
    template.resourceCountIs('AWS::EC2::FlowLog', 0);
  });

  test('does not create CloudWatch Log Group', () => {
    template.resourceCountIs('AWS::Logs::LogGroup', 0);
  });
});

// ---------- IamRoleStack ----------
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

  test('creates VPC Flow Log Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-vpc-flowlog',
      AssumeRolePolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Action: 'sts:AssumeRole',
            Principal: { Service: 'vpc-flow-logs.amazonaws.com' },
          }),
        ]),
      },
    });
  });

  test('creates Flow Log managed policy with CloudWatch Logs permissions', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'template-dev-iam-policy-vpc-flowlog',
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Action: Match.arrayWith([
              'logs:CreateLogGroup',
              'logs:CreateLogStream',
              'logs:PutLogEvents',
            ]),
          }),
        ]),
      },
    });
  });
});
