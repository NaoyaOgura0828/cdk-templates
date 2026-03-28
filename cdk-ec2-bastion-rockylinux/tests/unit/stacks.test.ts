import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { devConfig } from '../../config/dev';
import { NetworkStack } from '../../lib/network';
import { IamRoleStack } from '../../lib/iamRole';
import { KmsStack } from '../../lib/kms';
import { SecurityGroupStack } from '../../lib/securityGroup';
import { Ec2BastionStack } from '../../lib/ec2Bastion';

describe('IamRoleStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new IamRoleStack(app, 'TestIamRole', {
      config: devConfig,
      env: { account: '123456789012', region: 'ap-northeast-1' },
    });
    template = Template.fromStack(stack);
  });

  test('creates EC2 Bastion IAM Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-ec2-bastion',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: {
              Service: 'ec2.amazonaws.com',
            },
          },
        ],
      },
    });
  });

  test('creates VPC FlowLog IAM Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-vpc-flowlog',
    });
  });

  test('creates Instance Profile', () => {
    template.hasResourceProperties('AWS::IAM::InstanceProfile', {
      InstanceProfileName: 'template-dev-iam-instanceprofile-bastion',
    });
  });

  test('creates FlowLog managed policy', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'template-dev-iam-policy-vpc-flowlog',
    });
  });

  test('has correct resource counts', () => {
    template.resourceCountIs('AWS::IAM::Role', 2);
    template.resourceCountIs('AWS::IAM::InstanceProfile', 1);
    template.resourceCountIs('AWS::IAM::ManagedPolicy', 1);
  });
});

describe('NetworkStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetwork', {
      config: devConfig,
      env: { account: '123456789012', region: 'ap-northeast-1' },
    });
    template = Template.fromStack(stack);
  });

  test('creates VPC with correct CIDR', () => {
    template.hasResourceProperties('AWS::EC2::VPC', {
      CidrBlock: '10.0.0.0/16',
      EnableDnsSupport: true,
      EnableDnsHostnames: true,
    });
  });

  test('creates 4 subnets', () => {
    template.resourceCountIs('AWS::EC2::Subnet', 4);
  });

  test('creates public subnets with MapPublicIpOnLaunch', () => {
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.1.0/24',
      MapPublicIpOnLaunch: true,
    });
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.2.0/24',
      MapPublicIpOnLaunch: true,
    });
  });

  test('creates private subnets without MapPublicIpOnLaunch', () => {
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.10.0/24',
      MapPublicIpOnLaunch: false,
    });
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.20.0/24',
      MapPublicIpOnLaunch: false,
    });
  });

  test('creates Internet Gateway', () => {
    template.resourceCountIs('AWS::EC2::InternetGateway', 1);
  });

  test('creates 3 route tables (1 public + 2 private)', () => {
    template.resourceCountIs('AWS::EC2::RouteTable', 3);
  });

  test('does not create NAT Gateway when isCreateNatGateway is false', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 0);
  });

  test('creates VPC FlowLog', () => {
    template.hasResourceProperties('AWS::EC2::FlowLog', {
      ResourceType: 'VPC',
      TrafficType: 'ALL',
      MaxAggregationInterval: 600,
      LogDestinationType: 'cloud-watch-logs',
    });
  });

  test('creates FlowLog LogGroup', () => {
    template.hasResourceProperties('AWS::Logs::LogGroup', {
      LogGroupName: '/aws/vpc/template-dev-vpc',
    });
  });
});

describe('NetworkStack with VPC FlowLog disabled', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const configWithoutFlowLog = { ...devConfig, isEnabledVpcFlowLog: false };
    const stack = new NetworkStack(app, 'TestNetworkNoFlowLog', {
      config: configWithoutFlowLog,
      env: { account: '123456789012', region: 'ap-northeast-1' },
    });
    template = Template.fromStack(stack);
  });

  test('does not create VPC FlowLog when isEnabledVpcFlowLog is false', () => {
    template.resourceCountIs('AWS::EC2::FlowLog', 0);
  });

  test('does not create FlowLog LogGroup when isEnabledVpcFlowLog is false', () => {
    template.resourceCountIs('AWS::Logs::LogGroup', 0);
  });
});

describe('NetworkStack with NAT Gateway', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const configWithNat = { ...devConfig, isCreateNatGateway: true };
    const stack = new NetworkStack(app, 'TestNetworkNat', {
      config: configWithNat,
      env: { account: '123456789012', region: 'ap-northeast-1' },
    });
    template = Template.fromStack(stack);
  });

  test('creates 2 NAT Gateways', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 2);
  });

  test('creates 2 EIPs for NAT Gateways', () => {
    template.resourceCountIs('AWS::EC2::EIP', 2);
  });

  test('creates private routes to NAT Gateways', () => {
    // 1 public IGW route + 2 private NAT routes = 3
    template.resourceCountIs('AWS::EC2::Route', 3);
  });
});

describe('KmsStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new KmsStack(app, 'TestKms', {
      config: devConfig,
      env: { account: '123456789012', region: 'ap-northeast-1' },
    });
    template = Template.fromStack(stack);
  });

  test('creates KMS key with multi-region and rotation', () => {
    template.hasResourceProperties('AWS::KMS::Key', {
      Enabled: true,
      KeySpec: 'SYMMETRIC_DEFAULT',
      KeyUsage: 'ENCRYPT_DECRYPT',
      MultiRegion: true,
      EnableKeyRotation: true,
      Description: 'template-dev-kms-ebs',
    });
  });

  test('creates KMS alias', () => {
    template.hasResourceProperties('AWS::KMS::Alias', {
      AliasName: 'alias/template-dev-kms-ebs',
    });
  });

  test('has correct resource counts', () => {
    template.resourceCountIs('AWS::KMS::Key', 1);
    template.resourceCountIs('AWS::KMS::Alias', 1);
  });
});

describe('SecurityGroupStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new SecurityGroupStack(app, 'TestSg', {
      config: devConfig,
      env: { account: '123456789012', region: 'ap-northeast-1' },
    });
    template = Template.fromStack(stack);
  });

  test('creates security group with SSH ingress', () => {
    template.hasResourceProperties('AWS::EC2::SecurityGroup', {
      GroupName: 'template-dev-securitygroup-ec2-bastion',
      SecurityGroupIngress: [
        {
          Description: 'SSH',
          CidrIp: '0.0.0.0/0',
          FromPort: 22,
          ToPort: 22,
          IpProtocol: 'tcp',
        },
      ],
    });
  });

  test('has correct resource count', () => {
    template.resourceCountIs('AWS::EC2::SecurityGroup', 1);
  });
});

describe('Ec2BastionStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new Ec2BastionStack(app, 'TestEc2Bastion', {
      config: devConfig,
      env: { account: '123456789012', region: 'ap-northeast-1' },
    });
    template = Template.fromStack(stack);
  });

  test('creates Launch Template', () => {
    template.hasResourceProperties('AWS::EC2::LaunchTemplate', {
      LaunchTemplateName: 'template-dev-launchtemplate-bastion',
    });
  });

  test('creates EC2 Instance', () => {
    template.resourceCountIs('AWS::EC2::Instance', 1);
  });

  test('creates Elastic IP for bastion', () => {
    template.hasResourceProperties('AWS::EC2::EIP', {
      Domain: 'vpc',
    });
  });

  test('has correct resource counts', () => {
    template.resourceCountIs('AWS::EC2::LaunchTemplate', 1);
    template.resourceCountIs('AWS::EC2::Instance', 1);
    template.resourceCountIs('AWS::EC2::EIP', 1);
  });
});
