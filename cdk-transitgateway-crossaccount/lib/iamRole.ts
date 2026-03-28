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
