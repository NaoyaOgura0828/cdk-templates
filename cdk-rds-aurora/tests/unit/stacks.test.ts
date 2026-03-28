import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { NetworkStack } from '../../lib/network';
import { IamRoleStack } from '../../lib/iamRole';
import { KmsStack } from '../../lib/kms';
import { RdsStack } from '../../lib/rds';
import { SecretsManagerStack } from '../../lib/secretsManager';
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
  rdsEngine: 'aurora-postgresql',
  rdsEngineVersion: '16.6',
  rdsMasterUsername: 'postgres',
  rdsDbName: 'appdb',
  rdsBackupRetentionDays: 1,
  rdsDeletionProtection: false,
  rdsMinAcu: 0.5,
  rdsMaxAcu: 2,
  rdsPreferredMaintenanceWindow: 'sun:18:00-sun:18:30',
  rdsPreferredBackupWindow: '17:00-17:30',
  rdsEnablePerformanceInsights: true,
  rdsEnhancedMonitoringInterval: 60,
  rdsAllowedCidr: '10.0.0.0/16',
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

  test('creates RDS Enhanced Monitoring role', () => {
    const app = new cdk.App();
    const stack = new IamRoleStack(app, 'TestIamRole', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-rds-enhanced-monitoring',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Effect: 'Allow',
            Action: 'sts:AssumeRole',
            Principal: {
              Service: 'monitoring.rds.amazonaws.com',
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
              ':iam::aws:policy/service-role/AmazonRDSEnhancedMonitoringRole',
            ],
          ],
        },
      ],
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
      Description: 'template-dev-kms-rds-aurora',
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
      AliasName: 'alias/template-dev-kms-rds-aurora',
    });
  });
});

describe('RdsStack', () => {
  test('creates DB Subnet Group', () => {
    const app = new cdk.App();
    const stack = new RdsStack(app, 'TestRds', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::RDS::DBSubnetGroup', {
      DBSubnetGroupName: 'template-dev-rds-subnet-group',
      DBSubnetGroupDescription: 'template-dev-rds-subnet-group',
    });
  });

  test('creates Aurora Serverless v2 Cluster with correct config', () => {
    const app = new cdk.App();
    const stack = new RdsStack(app, 'TestRds', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::RDS::DBCluster', {
      DBClusterIdentifier: 'template-dev-rds-aurora-cluster',
      Engine: 'aurora-postgresql',
      EngineVersion: '16.6',
      DatabaseName: 'appdb',
      MasterUsername: 'postgres',
      ManageMasterUserPassword: true,
      StorageEncrypted: true,
      KmsKeyId: 'alias/template-dev-kms-rds-aurora',
      BackupRetentionPeriod: 1,
      DeletionProtection: false,
      EnableCloudwatchLogsExports: ['postgresql', 'upgrade'],
      ServerlessV2ScalingConfiguration: {
        MinCapacity: 0.5,
        MaxCapacity: 2,
      },
      PreferredMaintenanceWindow: 'sun:18:00-sun:18:30',
      PreferredBackupWindow: '17:00-17:30',
    });
  });

  test('creates Aurora DB Instance with db.serverless class', () => {
    const app = new cdk.App();
    const stack = new RdsStack(app, 'TestRds', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::RDS::DBInstance', {
      DBInstanceIdentifier: 'template-dev-rds-aurora-instance-1',
      DBInstanceClass: 'db.serverless',
      Engine: 'aurora-postgresql',
      EnablePerformanceInsights: true,
      MonitoringInterval: 60,
      AutoMinorVersionUpgrade: true,
    });
  });

  test('creates cluster with deletion protection for prod', () => {
    const app = new cdk.App();
    const prodTestConfig: EnvironmentConfig = {
      ...testConfig,
      envType: 'prod',
      rdsDeletionProtection: true,
      rdsBackupRetentionDays: 7,
      rdsMaxAcu: 16,
    };
    const stack = new RdsStack(app, 'TestRdsProd', {
      config: prodTestConfig,
      env: { account: prodTestConfig.account, region: prodTestConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::RDS::DBCluster', {
      DeletionProtection: true,
      BackupRetentionPeriod: 7,
    });
  });

  test('does not set MonitoringRoleArn when interval is 0', () => {
    const app = new cdk.App();
    const configNoMonitoring: EnvironmentConfig = {
      ...testConfig,
      rdsEnhancedMonitoringInterval: 0,
    };
    const stack = new RdsStack(app, 'TestRdsNoMonitoring', {
      config: configNoMonitoring,
      env: { account: configNoMonitoring.account, region: configNoMonitoring.region },
    });
    const template = Template.fromStack(stack);

    const resources = template.findResources('AWS::RDS::DBInstance');
    const instanceResource = Object.values(resources)[0];
    expect(instanceResource.Properties.MonitoringRoleArn).toBeUndefined();
    expect(instanceResource.Properties.MonitoringInterval).toBe(0);
  });
});

describe('SecretsManagerStack', () => {
  test('creates secret with auto-generated password', () => {
    const app = new cdk.App();
    const stack = new SecretsManagerStack(app, 'TestSecretsManager', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::SecretsManager::Secret', {
      Name: 'template-dev-rds-master-credentials',
      GenerateSecretString: {
        GenerateStringKey: 'password',
        ExcludePunctuation: true,
        PasswordLength: 32,
      },
    });
  });

  test('creates rotation schedule', () => {
    const app = new cdk.App();
    const stack = new SecretsManagerStack(app, 'TestSecretsManager', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::SecretsManager::RotationSchedule', {
      RotationRules: {
        AutomaticallyAfterDays: 30,
      },
    });
  });
});
