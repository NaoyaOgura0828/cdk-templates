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
          sid: 'AllowS3ArtifactBucket',
          actions: ['s3:GetObject', 's3:PutObject', 's3:GetBucketVersioning'],
          resources: [
            `arn:aws:s3:::${n.prefix}-s3-artifact-*`,
            `arn:aws:s3:::${n.prefix}-s3-artifact-*/*`,
          ],
        }),
        new iam.PolicyStatement({
          sid: 'AllowCodeBuild',
          actions: ['codebuild:StartBuild', 'codebuild:BatchGetBuilds'],
          resources: [`arn:aws:codebuild:*:${this.account}:project/${n.prefix}-*`],
        }),
        new iam.PolicyStatement({
          sid: 'AllowCodeStarConnections',
          actions: ['codestar-connections:UseConnection'],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowCodeDeploy',
          actions: [
            'codedeploy:CreateDeployment',
            'codedeploy:GetDeployment',
            'codedeploy:GetDeploymentConfig',
            'codedeploy:GetApplicationRevision',
            'codedeploy:RegisterApplicationRevision',
            'codedeploy:GetApplication',
          ],
          resources: ['*'],
        }),
      ],
    });

    // CodeBuild Image Push Role
    const codeBuildImagePushRole = new iam.Role(this, 'CodeBuildImagePush', {
      roleName: n.codeBuildImagePushRoleName,
      description: n.codeBuildImagePushRoleName,
      assumedBy: new iam.ServicePrincipal('codebuild.amazonaws.com'),
    });
    cdk.Tags.of(codeBuildImagePushRole).add('Name', n.codeBuildImagePushRoleName);
    cdk.Tags.of(codeBuildImagePushRole).add('SystemName', n.sys);
    cdk.Tags.of(codeBuildImagePushRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'CodeBuildImagePushPolicy', {
      managedPolicyName: n.codeBuildImagePushPolicyName,
      description: n.codeBuildImagePushPolicyName,
      roles: [codeBuildImagePushRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowEcrAuth',
          actions: ['ecr:GetAuthorizationToken'],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowEcrRepository',
          actions: [
            'ecr:BatchCheckLayerAvailability',
            'ecr:GetDownloadUrlForLayer',
            'ecr:BatchGetImage',
            'ecr:PutImage',
            'ecr:InitiateLayerUpload',
            'ecr:UploadLayerPart',
            'ecr:CompleteLayerUpload',
          ],
          resources: [`arn:aws:ecr:*:${this.account}:repository/*`],
        }),
        new iam.PolicyStatement({
          sid: 'AllowS3ArtifactBucket',
          actions: ['s3:GetObject', 's3:GetBucketVersioning'],
          resources: [
            `arn:aws:s3:::${n.prefix}-s3-artifact-*`,
            `arn:aws:s3:::${n.prefix}-s3-artifact-*/*`,
          ],
        }),
        new iam.PolicyStatement({
          sid: 'AllowCloudWatchLogs',
          actions: ['logs:CreateLogGroup', 'logs:CreateLogStream', 'logs:PutLogEvents'],
          resources: ['*'],
        }),
      ],
    });

    // CodeBuild CDK Deploy Role
    const codeBuildCdkDeployRole = new iam.Role(this, 'CodeBuildCdkDeploy', {
      roleName: n.codeBuildCdkDeployRoleName,
      description: n.codeBuildCdkDeployRoleName,
      assumedBy: new iam.ServicePrincipal('codebuild.amazonaws.com'),
    });
    cdk.Tags.of(codeBuildCdkDeployRole).add('Name', n.codeBuildCdkDeployRoleName);
    cdk.Tags.of(codeBuildCdkDeployRole).add('SystemName', n.sys);
    cdk.Tags.of(codeBuildCdkDeployRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'CodeBuildCdkDeployPolicy', {
      managedPolicyName: n.codeBuildCdkDeployPolicyName,
      description: n.codeBuildCdkDeployPolicyName,
      roles: [codeBuildCdkDeployRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowCloudFormation',
          actions: [
            'cloudformation:CreateStack',
            'cloudformation:UpdateStack',
            'cloudformation:DeleteStack',
            'cloudformation:DescribeStacks',
            'cloudformation:DescribeStackEvents',
            'cloudformation:GetTemplate',
            'cloudformation:GetTemplateSummary',
            'cloudformation:ValidateTemplate',
            'cloudformation:ListExports',
            'cloudformation:CreateChangeSet',
            'cloudformation:DescribeChangeSet',
            'cloudformation:ExecuteChangeSet',
            'cloudformation:DeleteChangeSet',
          ],
          resources: [
            `arn:aws:cloudformation:*:${this.account}:stack/${n.prefix}-*`,
            `arn:aws:cloudformation:*:${this.account}:stack/CDKToolkit/*`,
          ],
        }),
        new iam.PolicyStatement({
          sid: 'AllowCdkStagingBucket',
          actions: ['s3:GetObject', 's3:PutObject', 's3:ListBucket', 's3:GetBucketLocation'],
          resources: [
            `arn:aws:s3:::cdk-*-assets-${this.account}-*`,
            `arn:aws:s3:::cdk-*-assets-${this.account}-*/*`,
          ],
        }),
        new iam.PolicyStatement({
          sid: 'AllowSsmCdkContext',
          actions: ['ssm:GetParameter'],
          resources: [`arn:aws:ssm:*:${this.account}:parameter/cdk-bootstrap/*`],
        }),
        new iam.PolicyStatement({
          sid: 'AllowCdkBootstrapRoles',
          actions: ['sts:AssumeRole'],
          resources: [
            `arn:aws:iam::${this.account}:role/cdk-*-deploy-role-${this.account}-*`,
            `arn:aws:iam::${this.account}:role/cdk-*-file-publishing-role-${this.account}-*`,
            `arn:aws:iam::${this.account}:role/cdk-*-lookup-role-${this.account}-*`,
          ],
        }),
        new iam.PolicyStatement({
          sid: 'AllowEcs',
          actions: [
            'ecs:CreateService',
            'ecs:UpdateService',
            'ecs:DescribeServices',
            'ecs:RegisterTaskDefinition',
            'ecs:DeregisterTaskDefinition',
            'ecs:DescribeTaskDefinition',
            'ecs:TagResource',
            'ecs:UntagResource',
          ],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowPassRole',
          actions: ['iam:PassRole'],
          resources: [`arn:aws:iam::${this.account}:role/${n.prefix}-*`],
        }),
        new iam.PolicyStatement({
          sid: 'AllowS3ArtifactBucket',
          actions: ['s3:GetObject', 's3:GetBucketVersioning'],
          resources: [
            `arn:aws:s3:::${n.prefix}-s3-artifact-*`,
            `arn:aws:s3:::${n.prefix}-s3-artifact-*/*`,
          ],
        }),
        new iam.PolicyStatement({
          sid: 'AllowCloudWatchLogs',
          actions: ['logs:CreateLogGroup', 'logs:CreateLogStream', 'logs:PutLogEvents'],
          resources: ['*'],
        }),
      ],
    });

    // CodeDeploy Role
    const codeDeployRole = new iam.Role(this, 'CodeDeploy', {
      roleName: n.codeDeployRoleName,
      description: n.codeDeployRoleName,
      assumedBy: new iam.ServicePrincipal('codedeploy.amazonaws.com'),
    });
    cdk.Tags.of(codeDeployRole).add('Name', n.codeDeployRoleName);
    cdk.Tags.of(codeDeployRole).add('SystemName', n.sys);
    cdk.Tags.of(codeDeployRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'CodeDeployPolicy', {
      managedPolicyName: n.codeDeployPolicyName,
      description: n.codeDeployPolicyName,
      roles: [codeDeployRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowEcs',
          actions: [
            'ecs:DescribeServices',
            'ecs:CreateTaskSet',
            'ecs:UpdateServicePrimaryTaskSet',
            'ecs:DeleteTaskSet',
            'ecs:DescribeTaskSets',
            'ecs:RegisterTaskDefinition',
            'ecs:DeregisterTaskDefinition',
            'ecs:DescribeTaskDefinition',
          ],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowElb',
          actions: [
            'elasticloadbalancing:DescribeTargetGroups',
            'elasticloadbalancing:DescribeListeners',
            'elasticloadbalancing:ModifyListener',
            'elasticloadbalancing:DescribeRules',
            'elasticloadbalancing:ModifyRule',
          ],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowS3',
          actions: ['s3:GetObject', 's3:GetBucketVersioning'],
          resources: [
            `arn:aws:s3:::${n.prefix}-s3-artifact-*`,
            `arn:aws:s3:::${n.prefix}-s3-artifact-*/*`,
          ],
        }),
        new iam.PolicyStatement({
          sid: 'AllowLambdaHooks',
          actions: ['lambda:InvokeFunction'],
          resources: [`arn:aws:lambda:*:${this.account}:function:${n.prefix}-*`],
        }),
        new iam.PolicyStatement({
          sid: 'AllowPassRole',
          actions: ['iam:PassRole'],
          resources: ['*'],
          conditions: {
            StringLike: {
              'iam:PassedToService': 'ecs-tasks.amazonaws.com',
            },
          },
        }),
      ],
    });
  }
}
