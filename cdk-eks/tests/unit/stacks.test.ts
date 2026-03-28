import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { devConfig } from '../../config/dev';
import { NetworkStack } from '../../lib/network';
import { IamRoleStack } from '../../lib/iamRole';
import { KmsStack } from '../../lib/kms';
import { EksStack } from '../../lib/eks';
import { EnvironmentConfig } from '../../config/types';

const testConfig: EnvironmentConfig = {
  ...devConfig,
  account: '123456789012',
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

  test('creates VPC with correct CIDR', () => {
    template.hasResourceProperties('AWS::EC2::VPC', {
      CidrBlock: '10.0.0.0/16',
      EnableDnsSupport: true,
      EnableDnsHostnames: true,
    });
  });

  test('creates 2 public subnets', () => {
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.0.0/24',
      MapPublicIpOnLaunch: true,
      AvailabilityZone: 'ap-northeast-1a',
    });
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.1.0/24',
      MapPublicIpOnLaunch: true,
      AvailabilityZone: 'ap-northeast-1d',
    });
  });

  test('creates 2 private subnets', () => {
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.2.0/24',
      MapPublicIpOnLaunch: false,
      AvailabilityZone: 'ap-northeast-1a',
    });
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.3.0/24',
      MapPublicIpOnLaunch: false,
      AvailabilityZone: 'ap-northeast-1d',
    });
  });

  test('creates Internet Gateway', () => {
    template.resourceCountIs('AWS::EC2::InternetGateway', 1);
    template.resourceCountIs('AWS::EC2::VPCGatewayAttachment', 1);
  });

  test('creates public route to IGW', () => {
    template.hasResourceProperties('AWS::EC2::Route', {
      DestinationCidrBlock: '0.0.0.0/0',
    });
  });

  test('creates 3 route tables (1 public + 2 private)', () => {
    template.resourceCountIs('AWS::EC2::RouteTable', 3);
  });

  test('does not create NAT Gateway when isCreateNatGateway is false', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 0);
    template.resourceCountIs('AWS::EC2::EIP', 0);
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
    const natConfig: EnvironmentConfig = { ...testConfig, isCreateNatGateway: true };
    const stack = new NetworkStack(app, 'TestNetworkNatStack', {
      config: natConfig,
      env: { account: natConfig.account, region: natConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates 2 NAT Gateways and 2 EIPs', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 2);
    template.resourceCountIs('AWS::EC2::EIP', 2);
  });

  test('creates private routes to NAT Gateways', () => {
    // 1 public IGW route + 2 private NAT routes = 3 total
    template.resourceCountIs('AWS::EC2::Route', 3);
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

  test('creates EKS Cluster role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-eks-cluster',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: { Service: 'eks.amazonaws.com' },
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
              ':iam::aws:policy/AmazonEKSClusterPolicy',
            ],
          ],
        },
      ],
    });
  });

  test('creates Fargate Pod Execution role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-eks-fargateprofile',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: { Service: 'eks-fargate-pods.amazonaws.com' },
          },
        ],
      },
    });
  });

  test('creates VPC FlowLog role with policy', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-vpc-flowlog',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: { Service: 'vpc-flow-logs.amazonaws.com' },
          },
        ],
      },
    });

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

  test('creates exactly 3 IAM roles', () => {
    template.resourceCountIs('AWS::IAM::Role', 3);
  });
});

describe('KmsStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new KmsStack(app, 'TestKmsStack', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates multi-region KMS key', () => {
    template.hasResourceProperties('AWS::KMS::Key', {
      Enabled: true,
      KeySpec: 'SYMMETRIC_DEFAULT',
      KeyUsage: 'ENCRYPT_DECRYPT',
      Origin: 'AWS_KMS',
      MultiRegion: true,
      EnableKeyRotation: true,
      Description: 'template-dev-kms-eks',
    });
  });

  test('creates KMS alias', () => {
    template.hasResourceProperties('AWS::KMS::Alias', {
      AliasName: 'alias/template-dev-kms-eks',
    });
  });
});

describe('EksStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new EksStack(app, 'TestEksStack', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates EKS cluster with correct properties', () => {
    template.hasResourceProperties('AWS::EKS::Cluster', {
      Name: 'template-dev-eks-cluster',
      Version: '1.32',
      RoleArn: 'arn:aws:iam::123456789012:role/template-dev-iam-role-eks-cluster',
      AccessConfig: {
        BootstrapClusterCreatorAdminPermissions: true,
        AuthenticationMode: 'API_AND_CONFIG_MAP',
      },
      EncryptionConfig: [
        {
          Resources: ['secrets'],
          Provider: {
            KeyArn: 'arn:aws:kms:ap-northeast-1:123456789012:alias/template-dev-kms-eks',
          },
        },
      ],
    });
  });

  test('creates EKS cluster with logging enabled', () => {
    template.hasResourceProperties('AWS::EKS::Cluster', {
      Logging: {
        ClusterLogging: {
          EnabledTypes: [
            { Type: 'api' },
            { Type: 'audit' },
            { Type: 'authenticator' },
            { Type: 'controllerManager' },
            { Type: 'scheduler' },
          ],
        },
      },
    });
  });

  test('creates EKS cluster with endpoint access config', () => {
    template.hasResourceProperties('AWS::EKS::Cluster', {
      ResourcesVpcConfig: {
        EndpointPublicAccess: true,
        EndpointPrivateAccess: true,
        PublicAccessCidrs: ['0.0.0.0/0'],
      },
    });
  });

  test('creates 4 EKS addons', () => {
    template.resourceCountIs('AWS::EKS::Addon', 4);

    template.hasResourceProperties('AWS::EKS::Addon', {
      AddonName: 'eks-pod-identity-agent',
      AddonVersion: 'v1.3.5-eksbuild.2',
      ResolveConflicts: 'OVERWRITE',
    });

    template.hasResourceProperties('AWS::EKS::Addon', {
      AddonName: 'vpc-cni',
      AddonVersion: 'v1.19.2-eksbuild.5',
      ResolveConflicts: 'OVERWRITE',
    });

    template.hasResourceProperties('AWS::EKS::Addon', {
      AddonName: 'coredns',
      AddonVersion: 'v1.11.4-eksbuild.2',
      ResolveConflicts: 'OVERWRITE',
    });

    template.hasResourceProperties('AWS::EKS::Addon', {
      AddonName: 'kube-proxy',
      AddonVersion: 'v1.32.0-eksbuild.2',
      ResolveConflicts: 'OVERWRITE',
    });
  });

  test('creates Fargate Profile with 3 selectors', () => {
    template.hasResourceProperties('AWS::EKS::FargateProfile', {
      FargateProfileName: 'template-dev-eks-fargateprofile',
      PodExecutionRoleArn: 'arn:aws:iam::123456789012:role/template-dev-iam-role-eks-fargateprofile',
      Selectors: [
        { Namespace: 'default' },
        { Namespace: 'kube-system' },
        { Namespace: 'app' },
      ],
    });
  });

  test('creates EKS cluster with ipv4 network config', () => {
    template.hasResourceProperties('AWS::EKS::Cluster', {
      KubernetesNetworkConfig: {
        IpFamily: 'ipv4',
      },
    });
  });
});
