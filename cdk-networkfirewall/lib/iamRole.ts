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
    const tags = [
      { key: 'SystemName', value: n.sys },
      { key: 'EnvType', value: config.envType },
    ];

    // VPC FlowLog Role
    const flowLogRole = new iam.Role(this, 'IamRoleVpcFlowLog', {
      roleName: n.flowLogRoleName,
      description: n.flowLogRoleName,
      assumedBy: new iam.ServicePrincipal('vpc-flow-logs.amazonaws.com'),
    });
    cdk.Tags.of(flowLogRole).add('Name', n.flowLogRoleName);
    tags.forEach((t) => cdk.Tags.of(flowLogRole).add(t.key, t.value));

    new iam.ManagedPolicy(this, 'IamPolicyVpcFlowLog', {
      managedPolicyName: n.flowLogPolicyName,
      description: n.flowLogPolicyName,
      roles: [flowLogRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowCloudWatchLogs',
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
