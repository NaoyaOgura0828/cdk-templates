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

    // Step Functions Execution Role
    const sfnRole = new iam.Role(this, 'SfnExecution', {
      roleName: n.sfnExecutionRoleName,
      description: n.sfnExecutionRoleName,
      assumedBy: new iam.ServicePrincipal('states.amazonaws.com'),
    });
    cdk.Tags.of(sfnRole).add('Name', n.sfnExecutionRoleName);
    cdk.Tags.of(sfnRole).add('SystemName', n.sys);
    cdk.Tags.of(sfnRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'SfnExecutionPolicy', {
      managedPolicyName: n.sfnExecutionPolicyName,
      description: n.sfnExecutionPolicyName,
      roles: [sfnRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowInvokeLambda',
          actions: ['lambda:InvokeFunction'],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowSqs',
          actions: ['sqs:SendMessage'],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowSns',
          actions: ['sns:Publish'],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowCloudWatchLogs',
          actions: [
            'logs:CreateLogDelivery',
            'logs:CreateLogStream',
            'logs:GetLogDelivery',
            'logs:UpdateLogDelivery',
            'logs:DeleteLogDelivery',
            'logs:ListLogDeliveries',
            'logs:PutLogEvents',
            'logs:PutResourcePolicy',
            'logs:DescribeResourcePolicies',
            'logs:DescribeLogGroups',
          ],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowXRay',
          actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords',
            'xray:GetSamplingRules',
            'xray:GetSamplingTargets',
          ],
          resources: ['*'],
        }),
      ],
    });

    // Lambda Process Role
    const lambdaProcessRole = new iam.Role(this, 'LambdaProcess', {
      roleName: n.lambdaProcessRoleName,
      description: n.lambdaProcessRoleName,
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
    });
    cdk.Tags.of(lambdaProcessRole).add('Name', n.lambdaProcessRoleName);
    cdk.Tags.of(lambdaProcessRole).add('SystemName', n.sys);
    cdk.Tags.of(lambdaProcessRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'LambdaProcessPolicy', {
      managedPolicyName: n.lambdaProcessPolicyName,
      description: n.lambdaProcessPolicyName,
      roles: [lambdaProcessRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowCloudWatchLogs',
          actions: [
            'logs:CreateLogGroup',
            'logs:CreateLogStream',
            'logs:PutLogEvents',
          ],
          resources: ['*'],
        }),
      ],
    });

    // Lambda Error Handler Role
    const lambdaErrorHandlerRole = new iam.Role(this, 'LambdaErrorHandler', {
      roleName: n.lambdaErrorHandlerRoleName,
      description: n.lambdaErrorHandlerRoleName,
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
    });
    cdk.Tags.of(lambdaErrorHandlerRole).add('Name', n.lambdaErrorHandlerRoleName);
    cdk.Tags.of(lambdaErrorHandlerRole).add('SystemName', n.sys);
    cdk.Tags.of(lambdaErrorHandlerRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'LambdaErrorHandlerPolicy', {
      managedPolicyName: n.lambdaErrorHandlerPolicyName,
      description: n.lambdaErrorHandlerPolicyName,
      roles: [lambdaErrorHandlerRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowCloudWatchLogs',
          actions: [
            'logs:CreateLogGroup',
            'logs:CreateLogStream',
            'logs:PutLogEvents',
          ],
          resources: ['*'],
        }),
      ],
    });
  }
}
