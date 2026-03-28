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
      roleName: n.flowLogRoleName,
      description: n.flowLogRoleName,
      assumedBy: new iam.ServicePrincipal('vpc-flow-logs.amazonaws.com'),
    });

    cdk.Tags.of(flowLogRole).add('Name', n.flowLogRoleName);
    cdk.Tags.of(flowLogRole).add('SystemName', n.sys);
    cdk.Tags.of(flowLogRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'IamPolicyVpcFlowLog', {
      managedPolicyName: n.flowLogPolicyName,
      description: n.flowLogPolicyName,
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

    // OpenSearch Data Access Role (for applications to access collections)
    const opensearchDataAccessRole = new iam.Role(this, 'IamRoleOpenSearchDataAccess', {
      roleName: n.opensearchDataAccessRoleName,
      description: n.opensearchDataAccessRoleName,
      assumedBy: new iam.AccountPrincipal(config.account),
    });

    cdk.Tags.of(opensearchDataAccessRole).add('Name', n.opensearchDataAccessRoleName);
    cdk.Tags.of(opensearchDataAccessRole).add('SystemName', n.sys);
    cdk.Tags.of(opensearchDataAccessRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'IamPolicyOpenSearchDataAccess', {
      managedPolicyName: n.opensearchDataAccessPolicyName,
      description: n.opensearchDataAccessPolicyName,
      roles: [opensearchDataAccessRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowOpenSearchServerlessApiAccess',
          effect: iam.Effect.ALLOW,
          actions: [
            'aoss:APIAccessAll',
          ],
          resources: ['*'],
        }),
      ],
    });
  }
}
