import * as cdk from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface IamRoleStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class IamRoleStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: IamRoleStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // EC2 Bastion Role
    const bastionRole = new iam.Role(this, 'IamRoleEc2Bastion', {
      roleName: n.iamRoleEc2BastionName,
      description: n.iamRoleEc2BastionName,
      assumedBy: new iam.ServicePrincipal('ec2.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('AmazonSSMManagedInstanceCore'),
        iam.ManagedPolicy.fromAwsManagedPolicyName('CloudWatchAgentServerPolicy'),
      ],
    });
    cdk.Tags.of(bastionRole).add('Name', n.iamRoleEc2BastionName);
    cdk.Tags.of(bastionRole).add('SystemName', n.sys);
    cdk.Tags.of(bastionRole).add('EnvType', config.envType);

    new iam.CfnInstanceProfile(this, 'IamInstanceProfileBastion', {
      roles: [bastionRole.roleName],
      instanceProfileName: n.iamInstanceProfileBastionName,
    });

    // EC2 Windows Role
    const windowsRole = new iam.Role(this, 'IamRoleEc2Windows', {
      roleName: n.iamRoleEc2WindowsName,
      description: n.iamRoleEc2WindowsName,
      assumedBy: new iam.ServicePrincipal('ec2.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('AmazonSSMManagedInstanceCore'),
        iam.ManagedPolicy.fromAwsManagedPolicyName('CloudWatchAgentServerPolicy'),
      ],
    });
    cdk.Tags.of(windowsRole).add('Name', n.iamRoleEc2WindowsName);
    cdk.Tags.of(windowsRole).add('SystemName', n.sys);
    cdk.Tags.of(windowsRole).add('EnvType', config.envType);

    new iam.CfnInstanceProfile(this, 'IamInstanceProfileWindows', {
      roles: [windowsRole.roleName],
      instanceProfileName: n.iamInstanceProfileWindowsName,
    });

    // VPC FlowLog Delivery Role
    const flowLogRole = new iam.Role(this, 'IamRoleVpcFlowLog', {
      roleName: n.iamRoleVpcFlowLogName,
      description: n.iamRoleVpcFlowLogName,
      assumedBy: new iam.ServicePrincipal('vpc-flow-logs.amazonaws.com'),
    });
    cdk.Tags.of(flowLogRole).add('Name', n.iamRoleVpcFlowLogName);
    cdk.Tags.of(flowLogRole).add('SystemName', n.sys);
    cdk.Tags.of(flowLogRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'IamPolicyVpcFlowLog', {
      managedPolicyName: n.iamPolicyVpcFlowLogName,
      description: n.iamPolicyVpcFlowLogName,
      roles: [flowLogRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowCloudWatchLogs',
          effect: iam.Effect.ALLOW,
          actions: [
            'logs:CreateLogGroup',
            'logs:CreateLogStream',
            'logs:DescribeLogGroups',
            'logs:DescribeLogStreams',
            'logs:PutLogEvents',
          ],
          resources: ['*'],
        }),
      ],
    });
  }
}
