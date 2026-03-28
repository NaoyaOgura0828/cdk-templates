import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { devConfig } from '../../config/dev';
import { NetworkStack } from '../../lib/network';
import { IamRoleStack } from '../../lib/iamRole';
import { EcrStack } from '../../lib/ecr';
import { AlbStack } from '../../lib/alb';
import { EcsStack } from '../../lib/ecs';
import { AcmStack } from '../../lib/acm';

const config = devConfig;
const env = { account: config.account, region: config.region };

// --- NetworkStack ---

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

  it('should create VPC FlowLog when isEnabledVpcFlowLog is true', () => {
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

// --- IamRoleStack ---

describe('IamRoleStack', () => {
  const app = new cdk.App();
  const stack = new IamRoleStack(app, 'TestIamRole', { config, env });
  const template = Template.fromStack(stack);

  it('should create ECS task execution role when stack is synthesized', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-ecs-task-execution',
    });
  });

  it('should create ECS task app role when stack is synthesized', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-ecs-task-app',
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

// --- EcrStack ---

describe('EcrStack', () => {
  const app = new cdk.App();
  const stack = new EcrStack(app, 'TestEcr', { config, env });
  const template = Template.fromStack(stack);

  it('should create app ECR repository when stack is synthesized', () => {
    template.hasResourceProperties('AWS::ECR::Repository', {
      RepositoryName: 'template-dev-app',
    });
  });

  it('should create 1 ECR repository when stack is synthesized', () => {
    template.resourceCountIs('AWS::ECR::Repository', 1);
  });
});

// --- AlbStack ---

describe('AlbStack', () => {
  const app = new cdk.App();
  const stack = new AlbStack(app, 'TestAlb', { config, env });
  const template = Template.fromStack(stack);

  it('should create internet-facing ALB when stack is synthesized', () => {
    template.hasResourceProperties('AWS::ElasticLoadBalancingV2::LoadBalancer', {
      Scheme: 'internet-facing',
      Type: 'application',
    });
  });

  it('should create target group with IP type when stack is synthesized', () => {
    template.hasResourceProperties('AWS::ElasticLoadBalancingV2::TargetGroup', {
      TargetType: 'ip',
      Protocol: 'HTTP',
      Port: 80,
      HealthCheckPath: '/',
    });
  });

  it('should create HTTP listener on port 80 when stack is synthesized', () => {
    template.hasResourceProperties('AWS::ElasticLoadBalancingV2::Listener', {
      Protocol: 'HTTP',
      Port: 80,
    });
  });

  it('should not create HTTPS listener when acmCertificateArn is undefined', () => {
    // Only 1 listener (HTTP) should exist
    template.resourceCountIs('AWS::ElasticLoadBalancingV2::Listener', 1);
  });
});

describe('AlbStack with HTTPS', () => {
  const app = new cdk.App();
  const httpsConfig = {
    ...config,
    acmCertificateArn: 'arn:aws:acm:ap-northeast-1:PLACEHOLDER:certificate/test-cert',
    customDomain: 'app.example.com',
  };
  const stack = new AlbStack(app, 'TestAlbHttps', { config: httpsConfig, env });
  const template = Template.fromStack(stack);

  it('should create 2 listeners (HTTP + HTTPS) when acmCertificateArn is set', () => {
    template.resourceCountIs('AWS::ElasticLoadBalancingV2::Listener', 2);
  });

  it('should create HTTPS listener on port 443 when acmCertificateArn is set', () => {
    template.hasResourceProperties('AWS::ElasticLoadBalancingV2::Listener', {
      Protocol: 'HTTPS',
      Port: 443,
    });
  });

  it('should configure HTTP listener to redirect to HTTPS when acmCertificateArn is set', () => {
    template.hasResourceProperties('AWS::ElasticLoadBalancingV2::Listener', {
      Protocol: 'HTTP',
      Port: 80,
      DefaultActions: [
        {
          Type: 'redirect',
          RedirectConfig: {
            Protocol: 'HTTPS',
            Port: '443',
            StatusCode: 'HTTP_301',
          },
        },
      ],
    });
  });
});

// --- EcsStack ---

describe('EcsStack', () => {
  const app = new cdk.App();
  const stack = new EcsStack(app, 'TestEcs', { config, env });
  const template = Template.fromStack(stack);

  it('should create ECS cluster with Container Insights when stack is synthesized', () => {
    template.hasResourceProperties('AWS::ECS::Cluster', {
      ClusterName: 'template-dev-ecs-cluster',
      ClusterSettings: [{ Name: 'containerInsights', Value: 'enabled' }],
    });
  });

  it('should create Fargate task definition when stack is synthesized', () => {
    template.hasResourceProperties('AWS::ECS::TaskDefinition', {
      RequiresCompatibilities: ['FARGATE'],
      NetworkMode: 'awsvpc',
      Cpu: '256',
      Memory: '512',
    });
  });

  it('should create ECS service with circuit breaker when stack is synthesized', () => {
    template.hasResourceProperties('AWS::ECS::Service', {
      ServiceName: 'template-dev-ecs-service-app',
      DesiredCount: 1,
      DeploymentConfiguration: {
        MinimumHealthyPercent: 100,
        MaximumPercent: 200,
        DeploymentCircuitBreaker: { Enable: true, Rollback: true },
      },
    });
  });

  it('should configure ECS service with load balancer when stack is synthesized', () => {
    template.hasResourceProperties('AWS::ECS::Service', {
      LoadBalancers: [
        {
          ContainerName: 'app',
          ContainerPort: 80,
        },
      ],
    });
  });

  it('should create container with port mapping when stack is synthesized', () => {
    template.hasResourceProperties('AWS::ECS::TaskDefinition', {
      ContainerDefinitions: [
        {
          Name: 'app',
          Essential: true,
          PortMappings: [
            {
              ContainerPort: 80,
              Protocol: 'tcp',
            },
          ],
        },
      ],
    });
  });
});

// --- AcmStack ---

describe('AcmStack', () => {
  const app = new cdk.App();
  const stack = new AcmStack(app, 'TestAcm', { config, env });
  const template = Template.fromStack(stack);

  it('should not create certificate when customDomain is undefined', () => {
    template.resourceCountIs('AWS::CertificateManager::Certificate', 0);
  });
});

describe('AcmStack with custom domain', () => {
  const app = new cdk.App();
  const acmConfig = { ...config, customDomain: 'app.example.com' };
  const stack = new AcmStack(app, 'TestAcmDomain', { config: acmConfig, env });
  const template = Template.fromStack(stack);

  it('should create ACM certificate with DNS validation when customDomain is set', () => {
    template.hasResourceProperties('AWS::CertificateManager::Certificate', {
      DomainName: 'app.example.com',
      ValidationMethod: 'DNS',
    });
  });

  it('should create 1 certificate when customDomain is set', () => {
    template.resourceCountIs('AWS::CertificateManager::Certificate', 1);
  });
});
