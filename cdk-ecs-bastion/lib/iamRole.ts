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
      ],
    });

    // ECS Task Bastion Role
    const ecsTaskBastionRole = new iam.Role(this, 'EcsTaskBastion', {
      roleName: n.ecsTaskBastionRoleName,
      description: n.ecsTaskBastionRoleName,
      assumedBy: new iam.ServicePrincipal('ecs-tasks.amazonaws.com'),
    });
    cdk.Tags.of(ecsTaskBastionRole).add('Name', n.ecsTaskBastionRoleName);
    cdk.Tags.of(ecsTaskBastionRole).add('SystemName', n.sys);
    cdk.Tags.of(ecsTaskBastionRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'EcsTaskBastionPolicy', {
      managedPolicyName: n.ecsTaskBastionPolicyName,
      description: n.ecsTaskBastionPolicyName,
      roles: [ecsTaskBastionRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowEc2',
          actions: ['ec2:DescribeKeyPairs'],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowKms',
          actions: ['kms:Decrypt'],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowRoute53',
          actions: [
            'route53:ChangeResourceRecordSets',
            'route53:ListHostedZones',
            'route53:ListHostedZonesByName',
            'route53:ListResourceRecordSets',
          ],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowSystemsManager',
          actions: ['ssm:GetParameter'],
          resources: ['*'],
        }),
      ],
    });

    // FlowLog Delivery Role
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
