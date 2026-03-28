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

    new ec2.CfnSecurityGroup(this, 'SecurityGroupEcsBastion', {
      groupName: n.sgEcsBastionName,
      groupDescription: n.sgEcsBastionName,
      vpcId: vpc.vpcId,
      securityGroupIngress: [
        {
          description: 'SSH for FullOpen',
          cidrIp: '0.0.0.0/0',
          fromPort: 22,
          toPort: 22,
          ipProtocol: 'tcp',
        },
      ],
      tags: [
        { key: 'Name', value: n.sgEcsBastionName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
