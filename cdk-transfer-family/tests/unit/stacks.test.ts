import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { EnvironmentConfig } from '../../config/types';
import { NetworkStack } from '../../lib/network';
import { IamRoleStack } from '../../lib/iamRole';
import { S3Stack } from '../../lib/s3';
import { TransferStack } from '../../lib/transfer';

const testConfig: EnvironmentConfig = {
  envType: 'dev',
  account: '123456789012',
  region: 'ap-northeast-1',
  network: {
    vpcCidr: '10.0.0.0/16',
    publicSubnetCidrs: ['10.0.1.0/24', '10.0.2.0/24'],
    privateSubnetCidrs: ['10.0.11.0/24', '10.0.12.0/24'],
    isCreateNatGateway: true,
    isEnabledVpcFlowLog: true,
  },
  s3: {
    bucketSuffix: 'storage',
    enableVersioning: true,
    lifecycleTransitionDays: 90,
    lifecycleExpirationDays: 365,
  },
  transfer: {
    endpointType: 'PUBLIC',
    securityPolicy: 'TransferSecurityPolicy-2024-01',
    protocols: ['SFTP'],
  },
  user: {
    userName: 'sftpuser',
    sshPublicKey: 'ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQC... placeholder-key',
    homeDirectory: '/sftpuser',
  },
  route53: {
    enableCustomDomain: false,
  },
  security: {
    allowedCidr: '10.0.0.0/8',
  },
};

const env = { account: testConfig.account, region: testConfig.region };

describe('NetworkStack', () => {
  const app = new cdk.App();
  const stack = new NetworkStack(app, 'TestNetwork', { config: testConfig, env });
  const template = Template.fromStack(stack);

  it('should create VPC with correct CIDR', () => {
    template.hasResourceProperties('AWS::EC2::VPC', {
      CidrBlock: '10.0.0.0/16',
      EnableDnsSupport: true,
      EnableDnsHostnames: true,
    });
  });

  it('should create 4 subnets (2 public + 2 private)', () => {
    template.resourceCountIs('AWS::EC2::Subnet', 4);
  });

  it('should create public subnets with correct CIDRs', () => {
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.1.0/24',
      MapPublicIpOnLaunch: true,
    });
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.2.0/24',
      MapPublicIpOnLaunch: true,
    });
  });

  it('should create private subnets with correct CIDRs', () => {
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.11.0/24',
      MapPublicIpOnLaunch: false,
    });
    template.hasResourceProperties('AWS::EC2::Subnet', {
      CidrBlock: '10.0.12.0/24',
      MapPublicIpOnLaunch: false,
    });
  });

  it('should create Internet Gateway', () => {
    template.resourceCountIs('AWS::EC2::InternetGateway', 1);
  });

  it('should create NAT Gateway when isCreateNatGateway is true', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 1);
  });

  it('should create VPC Flow Log when isEnabledVpcFlowLog is true', () => {
    template.hasResourceProperties('AWS::EC2::FlowLog', {
      ResourceType: 'VPC',
      TrafficType: 'ALL',
      LogDestinationType: 'cloud-watch-logs',
    });
  });

  it('should create 2 route tables (public + private)', () => {
    template.resourceCountIs('AWS::EC2::RouteTable', 2);
  });
});

describe('NetworkStack without NAT Gateway and Flow Log', () => {
  const noNatConfig: EnvironmentConfig = {
    ...testConfig,
    network: {
      ...testConfig.network,
      isCreateNatGateway: false,
      isEnabledVpcFlowLog: false,
    },
  };
  const app = new cdk.App();
  const stack = new NetworkStack(app, 'TestNetworkNoNat', { config: noNatConfig, env });
  const template = Template.fromStack(stack);

  it('should not create NAT Gateway when isCreateNatGateway is false', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 0);
  });

  it('should not create VPC Flow Log when isEnabledVpcFlowLog is false', () => {
    template.resourceCountIs('AWS::EC2::FlowLog', 0);
  });
});

describe('IamRoleStack', () => {
  const app = new cdk.App();
  const stack = new IamRoleStack(app, 'TestIamRole', { config: testConfig, env });
  const template = Template.fromStack(stack);

  it('should create Transfer service role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'tf-dev-iam-role-transfer-service',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: { Service: 'transfer.amazonaws.com' },
          },
        ],
      },
    });
  });

  it('should create Transfer user role with S3 access', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'tf-dev-iam-role-transfer-user',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: { Service: 'transfer.amazonaws.com' },
          },
        ],
      },
    });
  });

  it('should create Transfer user policy with S3 object actions', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'tf-dev-iam-policy-transfer-user',
      PolicyDocument: {
        Statement: [
          {
            Sid: 'AllowListBucket',
            Action: 's3:ListBucket',
            Effect: 'Allow',
            Resource: 'arn:aws:s3:::tf-dev-s3-sftp-storage-123456789012',
          },
          {
            Sid: 'AllowS3ObjectAccess',
            Action: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject'],
            Effect: 'Allow',
            Resource: 'arn:aws:s3:::tf-dev-s3-sftp-storage-123456789012/*',
          },
        ],
      },
    });
  });

  it('should create Transfer logging role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'tf-dev-iam-role-transfer-logging',
    });
  });

  it('should create Flow Log delivery role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'tf-dev-iam-role-flowlog-delivery',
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
  });

  it('should create 4 IAM roles total', () => {
    template.resourceCountIs('AWS::IAM::Role', 4);
  });
});

describe('S3Stack', () => {
  const app = new cdk.App();
  const stack = new S3Stack(app, 'TestS3', { config: testConfig, env });
  const template = Template.fromStack(stack);

  it('should create S3 bucket with versioning enabled', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 'tf-dev-s3-sftp-storage-123456789012',
      VersioningConfiguration: {
        Status: 'Enabled',
      },
    });
  });

  it('should create S3 bucket with public access blocked', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    });
  });

  it('should create S3 bucket with S3-managed encryption', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketEncryption: {
        ServerSideEncryptionConfiguration: [
          {
            ServerSideEncryptionByDefault: {
              SSEAlgorithm: 'AES256',
            },
          },
        ],
      },
    });
  });

  it('should create S3 bucket with lifecycle rules', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      LifecycleConfiguration: {
        Rules: [
          {
            Id: 'SftpLifecycleRule',
            Status: 'Enabled',
            Transitions: [
              {
                StorageClass: 'STANDARD_IA',
                TransitionInDays: 90,
              },
            ],
            ExpirationInDays: 365,
          },
        ],
      },
    });
  });

  it('should retain bucket on deletion', () => {
    template.hasResource('AWS::S3::Bucket', {
      DeletionPolicy: 'Retain',
      UpdateReplacePolicy: 'Retain',
    });
  });
});

describe('TransferStack (PUBLIC endpoint)', () => {
  const app = new cdk.App();
  const stack = new TransferStack(app, 'TestTransfer', { config: testConfig, env });
  const template = Template.fromStack(stack);

  it('should create Transfer server with SFTP protocol', () => {
    template.hasResourceProperties('AWS::Transfer::Server', {
      Protocols: ['SFTP'],
      EndpointType: 'PUBLIC',
      IdentityProviderType: 'SERVICE_MANAGED',
      SecurityPolicyName: 'TransferSecurityPolicy-2024-01',
    });
  });

  it('should create Transfer server with structured logging', () => {
    template.hasResourceProperties('AWS::Transfer::Server', {
      LoggingRole: `arn:aws:iam::123456789012:role/tf-dev-iam-role-transfer-logging`,
    });
  });

  it('should create Transfer server with Name tag', () => {
    template.hasResourceProperties('AWS::Transfer::Server', {
      Tags: [
        { Key: 'EnvType', Value: 'dev' },
        { Key: 'Name', Value: 'tf-dev-transfer-server' },
        { Key: 'SystemName', Value: 'tf' },
      ],
    });
  });

  it('should create Transfer user with logical home directory', () => {
    template.hasResourceProperties('AWS::Transfer::User', {
      UserName: 'sftpuser',
      HomeDirectoryType: 'LOGICAL',
      HomeDirectoryMappings: [
        {
          Entry: '/',
          Target: '/tf-dev-s3-sftp-storage-123456789012/sftpuser',
        },
      ],
    });
  });

  it('should create Transfer user with SSH public key', () => {
    template.hasResourceProperties('AWS::Transfer::User', {
      SshPublicKeys: ['ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQC... placeholder-key'],
    });
  });

  it('should create Transfer user with correct role ARN', () => {
    template.hasResourceProperties('AWS::Transfer::User', {
      Role: 'arn:aws:iam::123456789012:role/tf-dev-iam-role-transfer-user',
    });
  });

  it('should not create Route53 record when enableCustomDomain is false', () => {
    template.resourceCountIs('AWS::Route53::RecordSet', 0);
  });

  it('should not create EIP when endpointType is PUBLIC', () => {
    template.resourceCountIs('AWS::EC2::EIP', 0);
  });
});
