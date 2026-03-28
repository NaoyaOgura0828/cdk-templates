import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { NetworkStack } from '../../lib/network';
import { IamRoleStack } from '../../lib/iamRole';
import { TransitGatewayStack } from '../../lib/transitGateway';
import { TransitGatewayAttachmentStack } from '../../lib/transitGatewayAttachment';
import { ResourceAccessManagerStack } from '../../lib/resourceAccessManager';
import { EnvironmentConfig } from '../../config/types';

const baseConfig: EnvironmentConfig = {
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
  amazonSideAsn: 64512,
  isDnsSupport: 'enable',
  isVpnEcmpSupport: 'enable',
  isDefaultRouteTableAssociation: 'disable',
  isDefaultRouteTablePropagation: 'disable',
  isMulticastSupport: 'disable',
  isAutoAcceptSharedAttachments: 'enable',
  attachmentDnsSupport: 'enable',
  attachmentIpv6Support: 'disable',
  attachmentApplianceModeSupport: 'disable',
  destinationCidrBlock: '20.0.0.0/16',
  isAllowExternalPrincipals: true,
  destinationAccountId: '987654321098',
};

const env = { account: baseConfig.account, region: baseConfig.region };

describe('NetworkStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetwork', { config: baseConfig, env });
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
    template.resourceCountIs('AWS::EC2::Subnet', 4);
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

  test('creates 2 private subnets', () => {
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

  test('creates public route table with IGW route', () => {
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

  test('creates VPC Flow Log', () => {
    template.hasResourceProperties('AWS::EC2::FlowLog', {
      ResourceType: 'VPC',
      TrafficType: 'ALL',
      MaxAggregationInterval: 600,
      LogDestinationType: 'cloud-watch-logs',
    });
  });

  test('creates CloudWatch Log Group for Flow Log', () => {
    template.hasResourceProperties('AWS::Logs::LogGroup', {
      LogGroupName: '/aws/vpc/template-dev-vpc',
    });
  });
});

describe('NetworkStack with VPC FlowLog disabled', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const config = { ...baseConfig, isEnabledVpcFlowLog: false };
    const stack = new NetworkStack(app, 'TestNetworkNoFlowLog', { config, env });
    template = Template.fromStack(stack);
  });

  test('does not create VPC FlowLog when isEnabledVpcFlowLog is false', () => {
    template.resourceCountIs('AWS::EC2::FlowLog', 0);
  });

  test('does not create CloudWatch Log Group for Flow Log when disabled', () => {
    template.resourceCountIs('AWS::Logs::LogGroup', 0);
  });
});

describe('NetworkStack with NAT Gateway', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const config = { ...baseConfig, isCreateNatGateway: true };
    const stack = new NetworkStack(app, 'TestNetworkNat', { config, env });
    template = Template.fromStack(stack);
  });

  test('creates 2 NAT Gateways when isCreateNatGateway is true', () => {
    template.resourceCountIs('AWS::EC2::NatGateway', 2);
  });

  test('creates 2 EIPs for NAT Gateways', () => {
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
    const stack = new IamRoleStack(app, 'TestIamRole', { config: baseConfig, env });
    template = Template.fromStack(stack);
  });

  test('creates VPC FlowLog IAM Role', () => {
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
  });

  test('creates VPC FlowLog Managed Policy', () => {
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

describe('TransitGatewayStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new TransitGatewayStack(app, 'TestTgw', { config: baseConfig, env });
    template = Template.fromStack(stack);
  });

  test('creates Transit Gateway with correct properties', () => {
    template.hasResourceProperties('AWS::EC2::TransitGateway', {
      AmazonSideAsn: 64512,
      DnsSupport: 'enable',
      VpnEcmpSupport: 'enable',
      DefaultRouteTableAssociation: 'disable',
      DefaultRouteTablePropagation: 'disable',
      MulticastSupport: 'disable',
      AutoAcceptSharedAttachments: 'enable',
    });
  });

  test('does not set TransitGatewayCidrBlocks when not provided', () => {
    template.hasResourceProperties('AWS::EC2::TransitGateway', {
      Description: 'template-dev-transitgateway',
    });
    // Verify no CIDR blocks when not specified
    const resources = template.findResources('AWS::EC2::TransitGateway');
    const tgwKey = Object.keys(resources)[0];
    expect(resources[tgwKey].Properties.TransitGatewayCidrBlocks).toBeUndefined();
  });
});

describe('TransitGatewayStack with CIDR Block', () => {
  test('sets TransitGatewayCidrBlocks when provided', () => {
    const app = new cdk.App();
    const config = { ...baseConfig, transitGatewayCidrBlock: '10.255.0.0/24' };
    const stack = new TransitGatewayStack(app, 'TestTgwCidr', { config, env });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::EC2::TransitGateway', {
      TransitGatewayCidrBlocks: ['10.255.0.0/24'],
    });
  });
});

describe('TransitGatewayAttachmentStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new TransitGatewayAttachmentStack(app, 'TestTgwAttachment', {
      config: baseConfig,
      env,
    });
    template = Template.fromStack(stack);
  });

  test('creates Transit Gateway VPC Attachment', () => {
    template.hasResourceProperties('AWS::EC2::TransitGatewayVpcAttachment', {
      Options: {
        DnsSupport: 'enable',
        Ipv6Support: 'disable',
        ApplianceModeSupport: 'disable',
      },
    });
  });

  test('creates Transit Gateway Route Table', () => {
    template.resourceCountIs('AWS::EC2::TransitGatewayRouteTable', 1);
  });

  test('creates source Route Table Association and Propagation', () => {
    template.resourceCountIs('AWS::EC2::TransitGatewayRouteTableAssociation', 1);
    template.resourceCountIs('AWS::EC2::TransitGatewayRouteTablePropagation', 1);
  });

  test('does not create destination Association/Propagation when destinationAttachmentId is not set', () => {
    // Only 1 association and 1 propagation (source only)
    template.resourceCountIs('AWS::EC2::TransitGatewayRouteTableAssociation', 1);
    template.resourceCountIs('AWS::EC2::TransitGatewayRouteTablePropagation', 1);
  });

  test('creates VPC routes to Transit Gateway in private route tables', () => {
    template.resourceCountIs('AWS::EC2::Route', 2);
    template.hasResourceProperties('AWS::EC2::Route', {
      DestinationCidrBlock: '20.0.0.0/16',
    });
  });
});

describe('TransitGatewayAttachmentStack with destination attachment', () => {
  test('creates destination Association and Propagation when destinationAttachmentId is set', () => {
    const app = new cdk.App();
    const config = { ...baseConfig, destinationAttachmentId: 'tgw-attach-destination123' };
    const stack = new TransitGatewayAttachmentStack(app, 'TestTgwAttachmentDest', {
      config,
      env,
    });
    const template = Template.fromStack(stack);

    template.resourceCountIs('AWS::EC2::TransitGatewayRouteTableAssociation', 2);
    template.resourceCountIs('AWS::EC2::TransitGatewayRouteTablePropagation', 2);
  });
});

describe('ResourceAccessManagerStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new ResourceAccessManagerStack(app, 'TestRam', {
      config: baseConfig,
      env,
    });
    template = Template.fromStack(stack);
  });

  test('creates RAM Resource Share', () => {
    template.hasResourceProperties('AWS::RAM::ResourceShare', {
      Name: 'template-dev-resourceaccessmanager-resourceshare-transitgateway',
      AllowExternalPrincipals: true,
      Principals: ['987654321098'],
      PermissionArns: [
        'arn:aws:ram::aws:permission/AWSRAMDefaultPermissionTransitGateway',
      ],
    });
  });
});
