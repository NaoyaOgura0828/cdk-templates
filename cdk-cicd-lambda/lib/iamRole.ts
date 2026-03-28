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

    // CodeBuild Role
    const codeBuildRole = new iam.Role(this, 'CodeBuild', {
      roleName: n.codeBuildRoleName,
      description: n.codeBuildRoleName,
      assumedBy: new iam.ServicePrincipal('codebuild.amazonaws.com'),
    });
    cdk.Tags.of(codeBuildRole).add('Name', n.codeBuildRoleName);
    cdk.Tags.of(codeBuildRole).add('SystemName', n.sys);
    cdk.Tags.of(codeBuildRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'CodeBuildPolicy', {
      managedPolicyName: n.codeBuildPolicyName,
      description: n.codeBuildPolicyName,
      roles: [codeBuildRole],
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
        new iam.PolicyStatement({
          sid: 'AllowEcr',
          actions: ['ecr:DescribeImages'],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowLambda',
          actions: ['lambda:UpdateFunctionCode'],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowS3',
          actions: ['s3:GetObject'],
          resources: ['*'],
        }),
      ],
    });

    // CodePipeline Role
    const codePipelineRole = new iam.Role(this, 'CodePipeline', {
      roleName: n.codePipelineRoleName,
      description: n.codePipelineRoleName,
      assumedBy: new iam.ServicePrincipal('codepipeline.amazonaws.com'),
    });
    cdk.Tags.of(codePipelineRole).add('Name', n.codePipelineRoleName);
    cdk.Tags.of(codePipelineRole).add('SystemName', n.sys);
    cdk.Tags.of(codePipelineRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'CodePipelinePolicy', {
      managedPolicyName: n.codePipelinePolicyName,
      description: n.codePipelinePolicyName,
      roles: [codePipelineRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowCodeBuild',
          actions: [
            'codebuild:BatchGetBuilds',
            'codebuild:StartBuild',
          ],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowEcr',
          actions: ['ecr:DescribeImages'],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowS3',
          actions: ['s3:GetObject', 's3:PutObject'],
          resources: ['*'],
        }),
      ],
    });

    // EventBridge CodePipeline Role
    const eventBridgeRole = new iam.Role(this, 'EventBridgeCodePipeline', {
      roleName: n.eventBridgeCodePipelineRoleName,
      description: n.eventBridgeCodePipelineRoleName,
      assumedBy: new iam.ServicePrincipal('events.amazonaws.com'),
    });
    cdk.Tags.of(eventBridgeRole).add('Name', n.eventBridgeCodePipelineRoleName);
    cdk.Tags.of(eventBridgeRole).add('SystemName', n.sys);
    cdk.Tags.of(eventBridgeRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'EventBridgeCodePipelinePolicy', {
      managedPolicyName: n.eventBridgeCodePipelinePolicyName,
      description: n.eventBridgeCodePipelinePolicyName,
      roles: [eventBridgeRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowCodePipeline',
          actions: ['codepipeline:StartPipelineExecution'],
          resources: ['*'],
        }),
      ],
    });

    // Lambda Execution Role
    const lambdaRole = new iam.Role(this, 'LambdaHelloworld', {
      roleName: n.lambdaExecutionRoleName,
      description: n.lambdaExecutionRoleName,
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
    });
    cdk.Tags.of(lambdaRole).add('Name', n.lambdaExecutionRoleName);
    cdk.Tags.of(lambdaRole).add('SystemName', n.sys);
    cdk.Tags.of(lambdaRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'LambdaHelloworldPolicy', {
      managedPolicyName: n.lambdaExecutionPolicyName,
      description: n.lambdaExecutionPolicyName,
      roles: [lambdaRole],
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
