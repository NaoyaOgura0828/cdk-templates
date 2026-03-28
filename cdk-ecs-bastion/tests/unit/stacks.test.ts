import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { devConfig } from '../../config/dev';
import { NetworkStack } from '../../lib/network';
import { IamRoleStack } from '../../lib/iamRole';
import { SecurityGroupStack } from '../../lib/securityGroup';
import { EcrStack } from '../../lib/ecr';
import { EcsStack } from '../../lib/ecs';
import { Route53Stack } from '../../lib/route53';

const config = devConfig;
const env = { account: config.account, region: config.region };

describe('NetworkStack', () => {
  const app = new cdk.App();
  const stack = new NetworkStack(app, 'TestNetwork', { config, env });
  const template = Template.fromStack(stack);

  it('should create VPC with correct CIDR when stack is synthesized', () => {
    template.hasResourceProperties('AWS::EC2::VPC', {
      CidrBlock: '10.0.0.0/16',
      EnableDnsSupport: true,
      EnableDnsHostnames: true,
    });
  });

  it('should create 4 subnets (2 public + 2 private) when stack is synthesized', () => {
    template.resourceCountIs('AWS::EC2::Subnet', 4);
  });

  it('should create internet gateway when stack is synthesized', () => {
    template.resourceCountIs('AWS::EC2::InternetGateway', 1);
  });

  it('should create 3 route tables (1 public + 2 private) when stack is synthesized', () => {
    template.resourceCountIs('AWS::EC2::RouteTable', 3);
  });

  it('should not create NAT Gateway when isCreateNatGateway is false', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 0);
  });

  it('should create VPC FlowLog when stack is synthesized', () => {
    template.hasResourceProperties('AWS::EC2::FlowLog', {
      ResourceType: 'VPC',
      TrafficType: 'ALL',
      MaxAggregationInterval: 600,
      LogDestinationType: 'cloud-watch-logs',
    });
  });
});

describe('NetworkStack without VPC FlowLog', () => {
  const app = new cdk.App();
  const noFlowLogConfig = { ...config, isEnabledVpcFlowLog: false };
  const stack = new NetworkStack(app, 'TestNetworkNoFlowLog', { config: noFlowLogConfig, env });
  const template = Template.fromStack(stack);

  it('should not create VPC FlowLog when isEnabledVpcFlowLog is false', () => {
    template.resourceCountIs('AWS::EC2::FlowLog', 0);
  });
});

describe('NetworkStack with NAT Gateway', () => {
  const app = new cdk.App();
  const natConfig = { ...config, isCreateNatGateway: true };
  const stack = new NetworkStack(app, 'TestNetworkNat', { config: natConfig, env });
  const template = Template.fromStack(stack);

  it('should create 2 NAT Gateways when isCreateNatGateway is true', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 2);
  });

  it('should create 2 EIPs for NAT Gateways when isCreateNatGateway is true', () => {
    template.resourceCountIs('AWS::EC2::EIP', 2);
  });
});

describe('IamRoleStack', () => {
  const app = new cdk.App();
  const stack = new IamRoleStack(app, 'TestIamRole', { config, env });
  const template = Template.fromStack(stack);

  it('should create ECS task execution role when stack is synthesized', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-ecs-task-execution',
    });
  });

  it('should create ECS task bastion role when stack is synthesized', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-ecs-task-bastion',
    });
  });

  it('should create VPC FlowLog role when stack is synthesized', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-vpc-flowlog',
    });
  });

  it('should create 3 IAM roles total when stack is synthesized', () => {
    template.resourceCountIs('AWS::IAM::Role', 3);
  });

  it('should create 3 managed policies total when stack is synthesized', () => {
    template.resourceCountIs('AWS::IAM::ManagedPolicy', 3);
  });
});

describe('EcrStack', () => {
  const app = new cdk.App();
  const stack = new EcrStack(app, 'TestEcr', { config, env });
  const template = Template.fromStack(stack);

  it('should create bastion ECR repository when stack is synthesized', () => {
    template.hasResourceProperties('AWS::ECR::Repository', {
      RepositoryName: 'bastion',
    });
  });

  it('should create 1 ECR repository when stack is synthesized', () => {
    template.resourceCountIs('AWS::ECR::Repository', 1);
  });
});

describe('Route53Stack', () => {
  const app = new cdk.App();
  const stack = new Route53Stack(app, 'TestRoute53', { config, env });
  const template = Template.fromStack(stack);

  it('should create hosted zone for bastion domain when stack is synthesized', () => {
    template.hasResourceProperties('AWS::Route53::HostedZone', {
      Name: 'bastion.ogura-linux.dev',
    });
  });

  it('should create 1 hosted zone when stack is synthesized', () => {
    template.resourceCountIs('AWS::Route53::HostedZone', 1);
  });
});
