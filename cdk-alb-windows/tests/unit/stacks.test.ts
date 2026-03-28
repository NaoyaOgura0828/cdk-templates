import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { devConfig } from '../../config/dev';
import { NetworkStack } from '../../lib/network';
import { IamRoleStack } from '../../lib/iamRole';
import { KmsStack } from '../../lib/kms';
import { AlbStack } from '../../lib/alb';
import { LaunchTemplateAsgStack } from '../../lib/launchTemplateAsg';
import { Ec2BastionStack } from '../../lib/ec2Bastion';

const config = devConfig;
const env = { account: config.account, region: config.region };

describe('NetworkStack', () => {
  const app = new cdk.App();
  const stack = new NetworkStack(app, 'TestNetwork', { config, env });
  const template = Template.fromStack(stack);

  test('creates VPC', () => {
    template.hasResourceProperties('AWS::EC2::VPC', {
      CidrBlock: '10.0.0.0/16',
      EnableDnsSupport: true,
      EnableDnsHostnames: true,
    });
  });

  test('creates 2 public subnets', () => {
    template.resourceCountIs('AWS::EC2::Subnet', 4);
    template.hasResourceProperties('AWS::EC2::Subnet', {
      MapPublicIpOnLaunch: true,
      AvailabilityZone: 'ap-northeast-1a',
    });
    template.hasResourceProperties('AWS::EC2::Subnet', {
      MapPublicIpOnLaunch: true,
      AvailabilityZone: 'ap-northeast-1d',
    });
  });

  test('creates 2 private subnets', () => {
    template.hasResourceProperties('AWS::EC2::Subnet', {
      MapPublicIpOnLaunch: false,
      AvailabilityZone: 'ap-northeast-1a',
    });
    template.hasResourceProperties('AWS::EC2::Subnet', {
      MapPublicIpOnLaunch: false,
      AvailabilityZone: 'ap-northeast-1d',
    });
  });

  test('creates Internet Gateway', () => {
    template.resourceCountIs('AWS::EC2::InternetGateway', 1);
    template.resourceCountIs('AWS::EC2::VPCGatewayAttachment', 1);
  });

  test('creates public route table with IGW route', () => {
    template.hasResourceProperties('AWS::EC2::Route', {
      DestinationCidrBlock: '0.0.0.0/0',
    });
  });

  test('creates 3 route tables (1 public + 2 private)', () => {
    template.resourceCountIs('AWS::EC2::RouteTable', 3);
  });

  test('does not create NAT Gateway when disabled', () => {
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
});

describe('NetworkStack with VPC FlowLog disabled', () => {
  const app = new cdk.App();
  const noFlowLogConfig = { ...config, isEnabledVpcFlowLog: false };
  const stack = new NetworkStack(app, 'TestNetworkNoFlowLog', { config: noFlowLogConfig, env });
  const template = Template.fromStack(stack);

  test('does not create VPC FlowLog when isEnabledVpcFlowLog is false', () => {
    template.resourceCountIs('AWS::EC2::FlowLog', 0);
  });
});

describe('NetworkStack with NAT Gateway', () => {
  const app = new cdk.App();
  const natConfig = { ...config, isCreateNatGateway: true };
  const stack = new NetworkStack(app, 'TestNetworkNat', { config: natConfig, env });
  const template = Template.fromStack(stack);

  test('creates 2 NAT Gateways when enabled', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 2);
  });

  test('creates 2 EIPs for NAT Gateways', () => {
    template.resourceCountIs('AWS::EC2::EIP', 2);
  });
});

describe('IamRoleStack', () => {
  const app = new cdk.App();
  const stack = new IamRoleStack(app, 'TestIamRole', { config, env });
  const template = Template.fromStack(stack);

  test('creates EC2 Bastion role with SSM and CloudWatch policies', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-ec2-bastion',
      ManagedPolicyArns: [
        { 'Fn::Join': ['', ['arn:', { Ref: 'AWS::Partition' }, ':iam::aws:policy/AmazonSSMManagedInstanceCore']] },
        { 'Fn::Join': ['', ['arn:', { Ref: 'AWS::Partition' }, ':iam::aws:policy/CloudWatchAgentServerPolicy']] },
      ],
    });
  });

  test('creates EC2 Windows role with SSM and CloudWatch policies', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-ec2-windows',
    });
  });

  test('creates VPC FlowLog delivery role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-vpc-flowlog',
    });
  });

  test('creates Bastion instance profile', () => {
    template.hasResourceProperties('AWS::IAM::InstanceProfile', {
      InstanceProfileName: 'template-dev-iam-instanceprofile-bastion',
    });
  });

  test('creates Windows instance profile', () => {
    template.hasResourceProperties('AWS::IAM::InstanceProfile', {
      InstanceProfileName: 'template-dev-iam-instanceprofile-windows',
    });
  });

  test('creates FlowLog managed policy', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'template-dev-iam-policy-vpc-flowlog',
    });
  });
});

describe('KmsStack', () => {
  const app = new cdk.App();
  const stack = new KmsStack(app, 'TestKms', { config, env });
  const template = Template.fromStack(stack);

  test('creates multi-region KMS key', () => {
    template.hasResourceProperties('AWS::KMS::Key', {
      Enabled: true,
      KeySpec: 'SYMMETRIC_DEFAULT',
      KeyUsage: 'ENCRYPT_DECRYPT',
      MultiRegion: true,
      EnableKeyRotation: true,
    });
  });

  test('creates KMS alias', () => {
    template.hasResourceProperties('AWS::KMS::Alias', {
      AliasName: 'alias/template-dev-kms-ebs',
    });
  });
});

describe('AlbStack', () => {
  const app = new cdk.App();
  const stack = new AlbStack(app, 'TestAlb', { config, env });
  const template = Template.fromStack(stack);

  test('creates internet-facing ALB', () => {
    template.hasResourceProperties('AWS::ElasticLoadBalancingV2::LoadBalancer', {
      Type: 'application',
      Name: 'template-dev-alb',
      Scheme: 'internet-facing',
      IpAddressType: 'ipv4',
    });
  });

  test('creates Target Group with health check', () => {
    template.hasResourceProperties('AWS::ElasticLoadBalancingV2::TargetGroup', {
      TargetType: 'instance',
      Name: 'template-dev-tg',
      Protocol: 'HTTP',
      Port: 80,
      HealthCheckProtocol: 'HTTP',
      HealthyThresholdCount: 5,
      UnhealthyThresholdCount: 8,
      HealthCheckTimeoutSeconds: 10,
      HealthCheckIntervalSeconds: 30,
    });
  });

  test('creates HTTP listener on port 80', () => {
    template.hasResourceProperties('AWS::ElasticLoadBalancingV2::Listener', {
      Protocol: 'HTTP',
      Port: 80,
    });
  });
});

describe('LaunchTemplateAsgStack', () => {
  const app = new cdk.App();
  const stack = new LaunchTemplateAsgStack(app, 'TestLtAsg', { config, env });
  const template = Template.fromStack(stack);

  test('creates Windows Launch Template', () => {
    template.hasResourceProperties('AWS::EC2::LaunchTemplate', {
      LaunchTemplateName: 'template-dev-launchtemplate-windows',
      LaunchTemplateData: {
        ImageId: 'ami-0da627640b8e12ab3',
        InstanceType: 'm5a.large',
        Monitoring: {
          Enabled: true,
        },
        MetadataOptions: {
          HttpEndpoint: 'enabled',
          HttpTokens: 'optional',
          InstanceMetadataTags: 'disabled',
        },
      },
    });
  });

  test('creates Auto Scaling Group', () => {
    template.hasResourceProperties('AWS::AutoScaling::AutoScalingGroup', {
      AutoScalingGroupName: 'template-dev-asg',
      MinSize: '0',
      MaxSize: '0',
      DesiredCapacity: '0',
      HealthCheckType: 'ELB',
    });
  });
});

describe('Ec2BastionStack', () => {
  const app = new cdk.App();
  const stack = new Ec2BastionStack(app, 'TestEc2Bastion', { config, env });
  const template = Template.fromStack(stack);

  test('creates Bastion Launch Template', () => {
    template.hasResourceProperties('AWS::EC2::LaunchTemplate', {
      LaunchTemplateName: 'template-dev-launchtemplate-bastion',
      LaunchTemplateData: {
        ImageId: 'ami-0940718254cbd517b',
        InstanceType: 't3.small',
      },
    });
  });

  test('creates EC2 Instance', () => {
    template.resourceCountIs('AWS::EC2::Instance', 1);
  });

  test('creates Elastic IP for Bastion', () => {
    template.hasResourceProperties('AWS::EC2::EIP', {
      Domain: 'vpc',
    });
  });
});
