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

    // EKS Cluster Role
    new iam.Role(this, 'IamRoleEksCluster', {
      roleName: n.eksClusterRoleName,
      description: n.eksClusterRoleName,
      assumedBy: new iam.ServicePrincipal('eks.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('AmazonEKSClusterPolicy'),
      ],
    });
    cdk.Tags.of(this).add('Name', n.eksClusterRoleName);

    // EKS Fargate Pod Execution Role
    new iam.Role(this, 'IamRoleEksFargateProfile', {
      roleName: n.eksFargateProfileRoleName,
      description: n.eksFargateProfileRoleName,
      assumedBy: new iam.ServicePrincipal('eks-fargate-pods.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('AmazonEKSFargatePodExecutionRolePolicy'),
      ],
    });

    // VPC FlowLog Role
    const flowLogRole = new iam.Role(this, 'IamRoleVpcFlowLog', {
      roleName: n.vpcFlowLogRoleName,
      description: n.vpcFlowLogRoleName,
      assumedBy: new iam.ServicePrincipal('vpc-flow-logs.amazonaws.com'),
    });

    new iam.ManagedPolicy(this, 'IamPolicyVpcFlowLog', {
      managedPolicyName: n.vpcFlowLogPolicyName,
      description: n.vpcFlowLogPolicyName,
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
