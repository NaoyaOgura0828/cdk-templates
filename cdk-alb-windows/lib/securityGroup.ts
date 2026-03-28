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

    // Bastion Security Group
    const sgBastion = new ec2.CfnSecurityGroup(this, 'SecurityGroupEc2Bastion', {
      groupName: n.sgBastionName,
      groupDescription: n.sgBastionName,
      vpcId: vpc.vpcId,
      securityGroupIngress: [
        {
          description: 'SSH from FullOpen',
          cidrIp: '0.0.0.0/0',
          fromPort: 22,
          toPort: 22,
          ipProtocol: 'tcp',
        },
      ],
      tags: [
        { key: 'Name', value: n.sgBastionName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // ALB Security Group
    const sgAlb = new ec2.CfnSecurityGroup(this, 'SecurityGroupAlb', {
      groupName: n.sgAlbName,
      groupDescription: n.sgAlbName,
      vpcId: vpc.vpcId,
      securityGroupIngress: [
        {
          description: 'HTTP from FullOpen',
          cidrIp: '0.0.0.0/0',
          fromPort: 80,
          toPort: 80,
          ipProtocol: 'tcp',
        },
        {
          description: 'HTTPS from FullOpen',
          cidrIp: '0.0.0.0/0',
          fromPort: 443,
          toPort: 443,
          ipProtocol: 'tcp',
        },
      ],
      tags: [
        { key: 'Name', value: n.sgAlbName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Windows Security Group
    new ec2.CfnSecurityGroup(this, 'SecurityGroupEc2Windows', {
      groupName: n.sgWindowsName,
      groupDescription: n.sgWindowsName,
      vpcId: vpc.vpcId,
      securityGroupIngress: [
        {
          description: 'RDP from Bastion',
          sourceSecurityGroupId: sgBastion.ref,
          fromPort: 3389,
          toPort: 3389,
          ipProtocol: 'tcp',
        },
        {
          description: 'HTTP from ApplicationLoadBalancer',
          sourceSecurityGroupId: sgAlb.ref,
          fromPort: 80,
          toPort: 80,
          ipProtocol: 'tcp',
        },
      ],
      tags: [
        { key: 'Name', value: n.sgWindowsName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
