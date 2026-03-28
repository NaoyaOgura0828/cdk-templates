import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { NetworkStack } from '../../lib/network';
import { IamRoleStack } from '../../lib/iamRole';
import { SecurityGroupStack } from '../../lib/securityGroup';
import { OpenSearchServerlessStack } from '../../lib/openSearchServerless';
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
  collectionName: 'test-collection',
  collectionType: 'VECTORSEARCH',
  standbyReplicas: 'DISABLED',
  useCustomKmsKey: false,
  enableVpcAccess: false,
  dataAccessPrincipalArns: ['arn:aws:iam::123456789012:role/test-role'],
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

  test('creates OpenSearch data access role', () => {
    const app = new cdk.App();
    const stack = new IamRoleStack(app, 'TestIamRole', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-opensearch-data-access',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Effect: 'Allow',
            Action: 'sts:AssumeRole',
            Principal: {
              AWS: {
                'Fn::Join': ['', ['arn:', { Ref: 'AWS::Partition' }, ':iam::123456789012:root']],
              },
            },
          },
        ],
      },
    });
  });

  test('creates OpenSearch data access managed policy', () => {
    const app = new cdk.App();
    const stack = new IamRoleStack(app, 'TestIamRole', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'template-dev-iam-policy-opensearch-data-access',
      PolicyDocument: {
        Statement: [
          {
            Sid: 'AllowOpenSearchServerlessApiAccess',
            Effect: 'Allow',
            Action: 'aoss:APIAccessAll',
            Resource: '*',
          },
        ],
      },
    });
  });
});

describe('OpenSearchServerlessStack', () => {
  test('creates encryption policy with AWS-owned key', () => {
    const app = new cdk.App();
    const stack = new OpenSearchServerlessStack(app, 'TestOpenSearch', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::OpenSearchServerless::SecurityPolicy', {
      Name: 'template-dev-opensearch-encryption',
      Type: 'encryption',
    });
  });

  test('creates encryption policy with custom KMS key when useCustomKmsKey is true', () => {
    const configWithKms: EnvironmentConfig = { ...testConfig, useCustomKmsKey: true };
    const app = new cdk.App();
    const stack = new OpenSearchServerlessStack(app, 'TestOpenSearch', {
      config: configWithKms,
      env: { account: configWithKms.account, region: configWithKms.region },
    });
    const template = Template.fromStack(stack);

    const resources = template.findResources('AWS::OpenSearchServerless::SecurityPolicy');
    const encryptionPolicies = Object.values(resources).filter(
      (r: any) => r.Properties.Type === 'encryption',
    );
    expect(encryptionPolicies.length).toBe(1);

    const policyBody = JSON.parse(encryptionPolicies[0].Properties.Policy);
    expect(policyBody.AWSOwnedKey).toBe(false);
    expect(policyBody.KmsARN).toContain('kms-opensearch-serverless');
  });

  test('creates network policy with public access when enableVpcAccess is false', () => {
    const app = new cdk.App();
    const stack = new OpenSearchServerlessStack(app, 'TestOpenSearch', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    const resources = template.findResources('AWS::OpenSearchServerless::SecurityPolicy');
    const networkPolicies = Object.values(resources).filter(
      (r: any) => r.Properties.Type === 'network',
    );
    expect(networkPolicies.length).toBe(1);

    const policyBody = JSON.parse(networkPolicies[0].Properties.Policy);
    expect(policyBody[0].AllowFromPublic).toBe(true);
  });

  test('does not create VPC endpoint when enableVpcAccess is false', () => {
    const app = new cdk.App();
    const stack = new OpenSearchServerlessStack(app, 'TestOpenSearch', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.resourceCountIs('AWS::OpenSearchServerless::VpcEndpoint', 0);
  });

  test('creates data access policy', () => {
    const app = new cdk.App();
    const stack = new OpenSearchServerlessStack(app, 'TestOpenSearch', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::OpenSearchServerless::AccessPolicy', {
      Name: 'template-dev-opensearch-data-access',
      Type: 'data',
    });
  });

  test('creates data access policy with correct principals', () => {
    const app = new cdk.App();
    const stack = new OpenSearchServerlessStack(app, 'TestOpenSearch', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    const resources = template.findResources('AWS::OpenSearchServerless::AccessPolicy');
    const accessPolicy = Object.values(resources)[0];
    const policyBody = JSON.parse(accessPolicy.Properties.Policy);
    expect(policyBody[0].Principal).toEqual(['arn:aws:iam::123456789012:role/test-role']);
  });

  test('creates collection with correct type and standby replicas', () => {
    const app = new cdk.App();
    const stack = new OpenSearchServerlessStack(app, 'TestOpenSearch', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::OpenSearchServerless::Collection', {
      Name: 'test-collection',
      Type: 'VECTORSEARCH',
      StandbyReplicas: 'DISABLED',
    });
  });

  test('creates collection with SEARCH type', () => {
    const configSearch: EnvironmentConfig = { ...testConfig, collectionType: 'SEARCH' };
    const app = new cdk.App();
    const stack = new OpenSearchServerlessStack(app, 'TestOpenSearch', {
      config: configSearch,
      env: { account: configSearch.account, region: configSearch.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::OpenSearchServerless::Collection', {
      Name: 'test-collection',
      Type: 'SEARCH',
    });
  });

  test('creates collection with TIMESERIES type', () => {
    const configTimeseries: EnvironmentConfig = { ...testConfig, collectionType: 'TIMESERIES' };
    const app = new cdk.App();
    const stack = new OpenSearchServerlessStack(app, 'TestOpenSearch', {
      config: configTimeseries,
      env: { account: configTimeseries.account, region: configTimeseries.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::OpenSearchServerless::Collection', {
      Name: 'test-collection',
      Type: 'TIMESERIES',
    });
  });

  test('creates collection with standby replicas enabled', () => {
    const configReplicas: EnvironmentConfig = { ...testConfig, standbyReplicas: 'ENABLED' };
    const app = new cdk.App();
    const stack = new OpenSearchServerlessStack(app, 'TestOpenSearch', {
      config: configReplicas,
      env: { account: configReplicas.account, region: configReplicas.region },
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::OpenSearchServerless::Collection', {
      StandbyReplicas: 'ENABLED',
    });
  });

  test('collection depends on encryption and network policies', () => {
    const app = new cdk.App();
    const stack = new OpenSearchServerlessStack(app, 'TestOpenSearch', {
      config: testConfig,
      env: { account: testConfig.account, region: testConfig.region },
    });
    const template = Template.fromStack(stack);

    const collections = template.findResources('AWS::OpenSearchServerless::Collection');
    const collection = Object.values(collections)[0];
    expect(collection.DependsOn).toBeDefined();
    expect(collection.DependsOn.length).toBeGreaterThanOrEqual(3);
  });
});
