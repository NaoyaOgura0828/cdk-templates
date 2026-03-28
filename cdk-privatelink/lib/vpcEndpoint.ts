import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface VpcEndpointStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class VpcEndpointStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: VpcEndpointStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Lookup VPC, subnets, SG, route tables by name tags
    const vpc = ec2.Vpc.fromLookup(this, 'VpcLookup', {
      tags: { Name: n.vpcName },
    });

    const privateSubnet1a = ec2.Subnet.fromSubnetAttributes(this, 'PrivateSubnet1aLookup', {
      subnetId: cdk.Fn.importValue(`${n.prefix}-private-subnet-1a-id`).toString(),
    });
    const privateSubnet1d = ec2.Subnet.fromSubnetAttributes(this, 'PrivateSubnet1dLookup', {
      subnetId: cdk.Fn.importValue(`${n.prefix}-private-subnet-1d-id`).toString(),
    });

    const sg = ec2.SecurityGroup.fromLookupByName(this, 'SgLookup', n.sgVpcEndpointName, vpc);

    const privateRt1a = cdk.Fn.importValue(`${n.prefix}-private-rt-1a-id`).toString();
    const privateRt1d = cdk.Fn.importValue(`${n.prefix}-private-rt-1d-id`).toString();

    // ----- Gateway Endpoints -----
    if (config.gatewayEndpoints.enableS3Endpoint) {
      new ec2.CfnVPCEndpoint(this, 'VpceS3', {
        vpcId: vpc.vpcId,
        serviceName: `com.amazonaws.${config.region}.s3`,
        vpcEndpointType: 'Gateway',
        routeTableIds: [privateRt1a, privateRt1d],
      });
    }

    if (config.gatewayEndpoints.enableDynamoDbEndpoint) {
      new ec2.CfnVPCEndpoint(this, 'VpceDynamoDb', {
        vpcId: vpc.vpcId,
        serviceName: `com.amazonaws.${config.region}.dynamodb`,
        vpcEndpointType: 'Gateway',
        routeTableIds: [privateRt1a, privateRt1d],
      });
    }

    // ----- Interface Endpoints -----
    const interfaceEndpoints: Array<{ id: string; service: string; enabled: boolean }> = [
      { id: 'EcrApi', service: 'ecr.api', enabled: config.interfaceEndpoints.enableEcrApi },
      { id: 'EcrDkr', service: 'ecr.dkr', enabled: config.interfaceEndpoints.enableEcrDkr },
      { id: 'CloudWatchLogs', service: 'logs', enabled: config.interfaceEndpoints.enableCloudWatchLogs },
      { id: 'SecretsManager', service: 'secretsmanager', enabled: config.interfaceEndpoints.enableSecretsManager },
      { id: 'Ssm', service: 'ssm', enabled: config.interfaceEndpoints.enableSsm },
      { id: 'SsmMessages', service: 'ssmmessages', enabled: config.interfaceEndpoints.enableSsmMessages },
      { id: 'Ec2Messages', service: 'ec2messages', enabled: config.interfaceEndpoints.enableEc2Messages },
      { id: 'Sts', service: 'sts', enabled: config.interfaceEndpoints.enableSts },
      { id: 'Kms', service: 'kms', enabled: config.interfaceEndpoints.enableKms },
      { id: 'Ecs', service: 'ecs', enabled: config.interfaceEndpoints.enableEcs },
      { id: 'EcsAgent', service: 'ecs-agent', enabled: config.interfaceEndpoints.enableEcsAgent },
      { id: 'EcsTelemetry', service: 'ecs-telemetry', enabled: config.interfaceEndpoints.enableEcsTelemetry },
    ];

    for (const ep of interfaceEndpoints) {
      if (!ep.enabled) continue;

      new ec2.CfnVPCEndpoint(this, `Vpce${ep.id}`, {
        vpcId: vpc.vpcId,
        serviceName: `com.amazonaws.${config.region}.${ep.service}`,
        vpcEndpointType: 'Interface',
        subnetIds: [privateSubnet1a.subnetId, privateSubnet1d.subnetId],
        securityGroupIds: [sg.securityGroupId],
        privateDnsEnabled: true,
      });
    }
  }
}
