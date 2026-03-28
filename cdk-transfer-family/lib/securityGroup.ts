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

    new ec2.CfnSecurityGroup(this, 'SecurityGroupSftp', {
      groupName: n.sftpSgName,
      groupDescription: 'Security group for SFTP Transfer Family server',
      vpcId: vpc.vpcId,
      securityGroupIngress: [
        {
          description: 'Allow SFTP inbound',
          cidrIp: config.security.allowedCidr,
          ipProtocol: 'tcp',
          fromPort: 22,
          toPort: 22,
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
        { key: 'Name', value: n.sftpSgName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
