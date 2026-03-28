import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface SecurityGroupStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class SecurityGroupStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: SecurityGroupStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    const vpc = ec2.Vpc.fromLookup(this, 'VpcLookup', {
      tags: { Name: n.vpcName },
    });

    // ALB Security Group
    const albSg = new ec2.CfnSecurityGroup(this, 'SecurityGroupAlb', {
      groupName: n.sgAlbName,
      groupDescription: n.sgAlbName,
      vpcId: vpc.vpcId,
      securityGroupIngress: [
        {
          description: 'Allow HTTP from anywhere',
          cidrIp: '0.0.0.0/0',
          fromPort: 80,
          toPort: 80,
          ipProtocol: 'tcp',
        },
        {
          description: 'Allow HTTPS from anywhere',
          cidrIp: '0.0.0.0/0',
          fromPort: 443,
          toPort: 443,
          ipProtocol: 'tcp',
        },
      ],
      securityGroupEgress: [
        {
          description: 'Allow all outbound traffic',
          cidrIp: '0.0.0.0/0',
          ipProtocol: '-1',
        },
      ],
      tags: [
        { key: 'Name', value: n.sgAlbName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // ECS Security Group
    new ec2.CfnSecurityGroup(this, 'SecurityGroupEcs', {
      groupName: n.sgEcsName,
      groupDescription: n.sgEcsName,
      vpcId: vpc.vpcId,
      securityGroupIngress: [
        {
          description: 'Allow traffic from ALB',
          sourceSecurityGroupId: albSg.attrGroupId,
          fromPort: config.ecsContainerPort,
          toPort: config.ecsContainerPort,
          ipProtocol: 'tcp',
        },
      ],
      securityGroupEgress: [
        {
          description: 'Allow all outbound traffic',
          cidrIp: '0.0.0.0/0',
          ipProtocol: '-1',
        },
      ],
      tags: [
        { key: 'Name', value: n.sgEcsName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
