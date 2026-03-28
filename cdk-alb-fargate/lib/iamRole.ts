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

    // ECS Task Execution Role
    const ecsTaskExecutionRole = new iam.Role(this, 'EcsTaskExecution', {
      roleName: n.ecsTaskExecutionRoleName,
      description: n.ecsTaskExecutionRoleName,
      assumedBy: new iam.ServicePrincipal('ecs-tasks.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AmazonECSTaskExecutionRolePolicy'),
      ],
    });
    cdk.Tags.of(ecsTaskExecutionRole).add('Name', n.ecsTaskExecutionRoleName);
    cdk.Tags.of(ecsTaskExecutionRole).add('SystemName', n.sys);
    cdk.Tags.of(ecsTaskExecutionRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'EcsTaskExecutionPolicy', {
      managedPolicyName: n.ecsTaskExecutionPolicyName,
      description: n.ecsTaskExecutionPolicyName,
      roles: [ecsTaskExecutionRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowCloudWatchLogs',
          actions: ['logs:CreateLogGroup'],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowSecretsManager',
          actions: ['secretsmanager:GetSecretValue'],
          resources: [`arn:aws:secretsmanager:*:${this.account}:secret:${n.prefix}-*`],
        }),
        new iam.PolicyStatement({
          sid: 'AllowEcrPull',
          actions: [
            'ecr:GetAuthorizationToken',
            'ecr:BatchCheckLayerAvailability',
            'ecr:GetDownloadUrlForLayer',
            'ecr:BatchGetImage',
          ],
          resources: ['*'],
        }),
      ],
    });

    // ECS Task App Role
    const ecsTaskAppRole = new iam.Role(this, 'EcsTaskApp', {
      roleName: n.ecsTaskAppRoleName,
      description: n.ecsTaskAppRoleName,
      assumedBy: new iam.ServicePrincipal('ecs-tasks.amazonaws.com'),
    });
    cdk.Tags.of(ecsTaskAppRole).add('Name', n.ecsTaskAppRoleName);
    cdk.Tags.of(ecsTaskAppRole).add('SystemName', n.sys);
    cdk.Tags.of(ecsTaskAppRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'EcsTaskAppPolicy', {
      managedPolicyName: n.ecsTaskAppPolicyName,
      description: n.ecsTaskAppPolicyName,
      roles: [ecsTaskAppRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowCloudWatchLogs',
          actions: ['logs:CreateLogGroup', 'logs:CreateLogStream', 'logs:PutLogEvents'],
          resources: ['*'],
        }),
      ],
    });

    // VPC FlowLog Role
    const flowLogRole = new iam.Role(this, 'VpcFlowLog', {
      roleName: n.flowLogRoleName,
      description: n.flowLogRoleName,
      assumedBy: new iam.ServicePrincipal('vpc-flow-logs.amazonaws.com'),
    });
    cdk.Tags.of(flowLogRole).add('Name', n.flowLogRoleName);
    cdk.Tags.of(flowLogRole).add('SystemName', n.sys);
    cdk.Tags.of(flowLogRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'VpcFlowLogPolicy', {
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
