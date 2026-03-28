import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { NetworkStack } from '../../lib/network';
import { IamRoleStack } from '../../lib/iamRole';
import { KmsStack } from '../../lib/kms';
import { ElastiCacheStack } from '../../lib/elastiCache';
import { devConfig } from '../../config/dev';
import { prodConfig } from '../../config/prod';
import { EnvironmentConfig } from '../../config/types';

const testConfig: EnvironmentConfig = {
  envType: 'dev',
  account: '123456789012',
  region: 'ap-northeast-1',
  vpcCidrBlock: '10.0.0.0/16',
  subnetPublicCidrBlock1a: '10.0.1.0/24',
  subnetPublicCidrBlock1d: '10.0.2.0/24',
  subnetPrivateCidrBlock1a: '10.0.10.0/24',
  subnetPrivateCidrBlock1d: '10.0.20.0/24',
  isCreateNatGateway: false,
  isEnabledVpcFlowLog: true,
  majorEngineVersion: '7',
  snapshotRetentionLimit: 1,
  dailySnapshotTime: '16:00',
  dataStorageMinimum: 1,
  dataStorageMaximum: 2,
  ecpuPerSecondMinimum: 1000,
  ecpuPerSecondMaximum: 2000,
};

const testConfigWithNat: EnvironmentConfig = {
  ...testConfig,
  isCreateNatGateway: true,
};

describe('NetworkStack', () => {
  test('creates VPC with correct CIDR', () => {
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetwork', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::EC2::VPC', {
      CidrBlock: '10.0.0.0/16',
      EnableDnsSupport: true,
      EnableDnsHostnames: true,
    });
  });

  test('creates 4 subnets (2 public, 2 private)', () => {
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetwork', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.resourceCountIs('AWS::EC2::Subnet', 4);
  });

  test('creates public subnets with MapPublicIpOnLaunch', () => {
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetwork', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::EC2::Subnet', {
      MapPublicIpOnLaunch: true,
      CidrBlock: '10.0.1.0/24',
    });

    template.hasResourceProperties('AWS::EC2::Subnet', {
      MapPublicIpOnLaunch: true,
      CidrBlock: '10.0.2.0/24',
    });
  });

  test('creates private subnets without MapPublicIpOnLaunch', () => {
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetwork', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::EC2::Subnet', {
      MapPublicIpOnLaunch: false,
      CidrBlock: '10.0.10.0/24',
    });

    template.hasResourceProperties('AWS::EC2::Subnet', {
      MapPublicIpOnLaunch: false,
      CidrBlock: '10.0.20.0/24',
    });
  });

  test('creates Internet Gateway', () => {
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetwork', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.resourceCountIs('AWS::EC2::InternetGateway', 1);
    template.resourceCountIs('AWS::EC2::VPCGatewayAttachment', 1);
  });

  test('creates 3 route tables (1 public + 2 private)', () => {
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetwork', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.resourceCountIs('AWS::EC2::RouteTable', 3);
  });

  test('does not create NAT Gateway when isCreateNatGateway is false', () => {
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetwork', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.resourceCountIs('AWS::EC2::NatGateway', 0);
    template.resourceCountIs('AWS::EC2::EIP', 0);
  });

  test('creates NAT Gateways when isCreateNatGateway is true', () => {
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetworkNat', {
      config: testConfigWithNat,
      env: { account: testConfigWithNat.account, region: testConfigWithNat.region },
    });
    const template = Template.fromStack(stack);

    template.resourceCountIs('AWS::EC2::NatGateway', 2);
    template.resourceCountIs('AWS::EC2::EIP', 2);
  });

  test('creates VPC FlowLog', () => {
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetwork', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::EC2::FlowLog', {
      ResourceType: 'VPC',
      TrafficType: 'ALL',
      MaxAggregationInterval: 600,
      LogDestinationType: 'cloud-watch-logs',
    });
  });
});

describe('NetworkStack with VPC FlowLog disabled', () => {
  test('does not create VPC FlowLog when isEnabledVpcFlowLog is false', () => {
    const app = new cdk.App();
    const configWithoutFlowLog: EnvironmentConfig = { ...testConfig, isEnabledVpcFlowLog: false };
    const stack = new NetworkStack(app, 'TestNetworkNoFlowLog', {
      config: configWithoutFlowLog,
      env: { account: configWithoutFlowLog.account, region: configWithoutFlowLog.region },
    });
    const template = Template.fromStack(stack);

    template.resourceCountIs('AWS::EC2::FlowLog', 0);
  });

  test('does not create FlowLog LogGroup when isEnabledVpcFlowLog is false', () => {
    const app = new cdk.App();
    const configWithoutFlowLog: EnvironmentConfig = { ...testConfig, isEnabledVpcFlowLog: false };
    const stack = new NetworkStack(app, 'TestNetworkNoFlowLog', {
      config: configWithoutFlowLog,
      env: { account: configWithoutFlowLog.account, region: configWithoutFlowLog.region },
    });
    const template = Template.fromStack(stack);

    template.resourceCountIs('Custom::LogRetention', 0);
  });
});

describe('IamRoleStack', () => {
  test('creates FlowLog delivery role', () => {
    const app = new cdk.App();
    const stack = new IamRoleStack(app, 'TestIamRole', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-vpc-flowlog',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Effect: 'Allow',
            Action: 'sts:AssumeRole',
            Principal: {
              Service: 'vpc-flow-logs.amazonaws.com',
            },
          },
        ],
      },
    });
  });

  test('creates FlowLog managed policy with CloudWatch Logs permissions', () => {
    const app = new cdk.App();
    const stack = new IamRoleStack(app, 'TestIamRole', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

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

describe('KmsStack', () => {
  test('creates multi-region KMS key with rotation enabled', () => {
    const app = new cdk.App();
    const stack = new KmsStack(app, 'TestKms', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::KMS::Key', {
      Enabled: true,
      KeySpec: 'SYMMETRIC_DEFAULT',
      KeyUsage: 'ENCRYPT_DECRYPT',
      Origin: 'AWS_KMS',
      MultiRegion: true,
      EnableKeyRotation: true,
      Description: 'template-dev-kms-elasticache-serverless-redis',
    });
  });

  test('creates KMS alias', () => {
    const app = new cdk.App();
    const stack = new KmsStack(app, 'TestKms', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::KMS::Alias', {
      AliasName: 'alias/template-dev-kms-elasticache-serverless-redis',
    });
  });
});

describe('ElastiCacheStack', () => {
  test('creates ElastiCache Serverless Redis', () => {
    const app = new cdk.App();
    const stack = new ElastiCacheStack(app, 'TestElastiCache', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::ElastiCache::ServerlessCache', {
      ServerlessCacheName: 'template-dev-redis',
      Engine: 'redis',
      MajorEngineVersion: '7',
      KmsKeyId: 'alias/template-dev-kms-elasticache-serverless-redis',
      SnapshotRetentionLimit: 1,
      DailySnapshotTime: '16:00',
      CacheUsageLimits: {
        DataStorage: {
          Unit: 'GB',
          Minimum: 1,
          Maximum: 2,
        },
        ECPUPerSecond: {
          Minimum: 1000,
          Maximum: 2000,
        },
      },
    });
  });

  test('does not include UserGroupId when not set', () => {
    const app = new cdk.App();
    const stack = new ElastiCacheStack(app, 'TestElastiCache', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    const resources = template.findResources('AWS::ElastiCache::ServerlessCache');
    const cacheResource = Object.values(resources)[0];
    expect(cacheResource.Properties.UserGroupId).toBeUndefined();
  });

  test('includes UserGroupId when set', () => {
    const configWithUserGroup: EnvironmentConfig = {
      ...testConfig,
      userGroupId: 'my-user-group',
    };
    const app = new cdk.App();
    const stack = new ElastiCacheStack(app, 'TestElastiCache', {
      config: configWithUserGroup,
      env: { account: configWithUserGroup.account, region: configWithUserGroup.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::ElastiCache::ServerlessCache', {
      UserGroupId: 'my-user-group',
    });
  });

  test('includes FinalSnapshotName when set', () => {
    const configWithSnapshot: EnvironmentConfig = {
      ...testConfig,
      finalSnapshotName: 'my-final-snapshot',
    };
    const app = new cdk.App();
    const stack = new ElastiCacheStack(app, 'TestElastiCache', {
      config: configWithSnapshot,
      env: { account: configWithSnapshot.account, region: configWithSnapshot.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::ElastiCache::ServerlessCache', {
      FinalSnapshotName: 'my-final-snapshot',
    });
  });
});
