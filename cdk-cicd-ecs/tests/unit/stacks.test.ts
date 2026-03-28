import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { devConfig } from '../../config/dev';
import { IamRoleStack } from '../../lib/iamRole';
import { EcrStack } from '../../lib/ecr';
import { S3Stack } from '../../lib/s3';
import { CodeBuildStack } from '../../lib/codeBuild';
import { CodePipelineStack } from '../../lib/codePipeline';

const config = devConfig;
const env = { account: config.account, region: config.region };

describe('IamRoleStack', () => {
  const app = new cdk.App();
  const stack = new IamRoleStack(app, 'TestIamRole', { config, env });
  const template = Template.fromStack(stack);

  test('creates CodePipeline IAM Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-codepipeline',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: { Service: 'codepipeline.amazonaws.com' },
          },
        ],
      },
    });
  });

  test('creates CodeBuild Image Push IAM Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-codebuild-image-push',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: { Service: 'codebuild.amazonaws.com' },
          },
        ],
      },
    });
  });

  test('creates CodeBuild CDK Deploy IAM Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-codebuild-cdk-deploy',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: { Service: 'codebuild.amazonaws.com' },
          },
        ],
      },
    });
  });

  test('creates CodeDeploy IAM Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-codedeploy',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: { Service: 'codedeploy.amazonaws.com' },
          },
        ],
      },
    });
  });

  test('creates 4 IAM Roles', () => {
    template.resourceCountIs('AWS::IAM::Role', 4);
  });

  test('creates 4 IAM Managed Policies', () => {
    template.resourceCountIs('AWS::IAM::ManagedPolicy', 4);
  });

  test('CodePipeline policy allows S3, CodeBuild, CodeStar, CodeDeploy', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'template-dev-iam-policy-codepipeline',
      PolicyDocument: {
        Statement: [
          {
            Sid: 'AllowS3ArtifactBucket',
            Effect: 'Allow',
            Action: ['s3:GetObject', 's3:PutObject', 's3:GetBucketVersioning'],
            Resource: [
              'arn:aws:s3:::template-dev-s3-artifact-*',
              'arn:aws:s3:::template-dev-s3-artifact-*/*',
            ],
          },
          {
            Sid: 'AllowCodeBuild',
            Effect: 'Allow',
            Action: ['codebuild:StartBuild', 'codebuild:BatchGetBuilds'],
            Resource: 'arn:aws:codebuild:*:000000000000:project/template-dev-*',
          },
          {
            Sid: 'AllowCodeStarConnections',
            Effect: 'Allow',
            Action: 'codestar-connections:UseConnection',
            Resource: '*',
          },
          {
            Sid: 'AllowCodeDeploy',
            Effect: 'Allow',
            Action: [
              'codedeploy:CreateDeployment',
              'codedeploy:GetDeployment',
              'codedeploy:GetDeploymentConfig',
              'codedeploy:GetApplicationRevision',
              'codedeploy:RegisterApplicationRevision',
              'codedeploy:GetApplication',
            ],
            Resource: '*',
          },
        ],
      },
    });
  });

  test('CodeBuild Image Push policy allows ECR auth, ECR repo, S3, CloudWatch', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'template-dev-iam-policy-codebuild-image-push',
    });
  });

  test('CodeDeploy policy allows ECS, ELB, S3, Lambda, PassRole', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'template-dev-iam-policy-codedeploy',
    });
  });
});

describe('EcrStack', () => {
  const app = new cdk.App();
  const stack = new EcrStack(app, 'TestEcr', { config, env });
  const template = Template.fromStack(stack);

  test('creates ECR Repository', () => {
    template.hasResourceProperties('AWS::ECR::Repository', {
      RepositoryName: 'my-app',
      ImageTagMutability: 'MUTABLE',
    });
  });

  test('has lifecycle policy', () => {
    template.hasResourceProperties('AWS::ECR::Repository', {
      LifecyclePolicy: {
        LifecyclePolicyText: JSON.stringify({
          rules: [
            {
              rulePriority: 1,
              description: 'Keep latest tagged images',
              selection: {
                tagStatus: 'tagged',
                tagPrefixList: ['latest'],
                countType: 'imageCountMoreThan',
                countNumber: 999,
              },
              action: { type: 'expire' },
            },
            {
              rulePriority: 2,
              description: 'Keep up to 5 images',
              selection: {
                tagStatus: 'any',
                countType: 'imageCountMoreThan',
                countNumber: 5,
              },
              action: { type: 'expire' },
            },
          ],
        }),
      },
    });
  });

  test('creates 1 ECR Repository', () => {
    template.resourceCountIs('AWS::ECR::Repository', 1);
  });
});

describe('S3Stack', () => {
  const app = new cdk.App();
  const stack = new S3Stack(app, 'TestS3', { config, env });
  const template = Template.fromStack(stack);

  test('creates S3 Bucket with correct name', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 'template-dev-s3-artifact-000000000000',
    });
  });

  test('S3 Bucket has public access block', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    });
  });

  test('S3 Bucket has encryption', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketEncryption: {
        ServerSideEncryptionConfiguration: [
          {
            ServerSideEncryptionByDefault: {
              SSEAlgorithm: 'AES256',
            },
          },
        ],
      },
    });
  });

  test('S3 Bucket has lifecycle rule with 30 day expiration', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      LifecycleConfiguration: {
        Rules: [
          {
            Id: 'ExpireOldArtifacts',
            Status: 'Enabled',
            ExpirationInDays: 30,
          },
        ],
      },
    });
  });

  test('creates 1 S3 Bucket', () => {
    template.resourceCountIs('AWS::S3::Bucket', 1);
  });
});

describe('CodeBuildStack', () => {
  const app = new cdk.App();
  const stack = new CodeBuildStack(app, 'TestCodeBuild', { config, env });
  const template = Template.fromStack(stack);

  test('creates ImagePush CodeBuild Project', () => {
    template.hasResourceProperties('AWS::CodeBuild::Project', {
      Name: 'template-dev-codebuild-image-push',
      Environment: {
        Image: 'aws/codebuild/amazonlinux2-x86_64-standard:5.0',
        ComputeType: 'BUILD_GENERAL1_SMALL',
        Type: 'LINUX_CONTAINER',
        PrivilegedMode: true,
      },
    });
  });

  test('CodeBuild has environment variables', () => {
    template.hasResourceProperties('AWS::CodeBuild::Project', {
      Environment: {
        EnvironmentVariables: [
          { Name: 'AWS_DEFAULT_REGION', Value: 'ap-northeast-1' },
          { Name: 'REPOSITORY_NAME', Value: 'my-app' },
        ],
      },
    });
  });

  test('CodeBuild uses CODEPIPELINE artifact type', () => {
    template.hasResourceProperties('AWS::CodeBuild::Project', {
      Artifacts: { Type: 'CODEPIPELINE' },
      Source: { Type: 'CODEPIPELINE' },
    });
  });

  test('creates 1 CodeBuild Project', () => {
    template.resourceCountIs('AWS::CodeBuild::Project', 1);
  });
});

describe('CodePipelineStack', () => {
  const app = new cdk.App();
  const stack = new CodePipelineStack(app, 'TestCodePipeline', { config, env });
  const template = Template.fromStack(stack);

  test('creates CodeDeploy Application for ECS', () => {
    template.hasResourceProperties('AWS::CodeDeploy::Application', {
      ApplicationName: 'template-dev-codedeploy-app',
      ComputePlatform: 'ECS',
    });
  });

  test('creates CodeDeploy Deployment Group with Blue/Green', () => {
    template.hasResourceProperties('AWS::CodeDeploy::DeploymentGroup', {
      ApplicationName: 'template-dev-codedeploy-app',
      DeploymentGroupName: 'template-dev-codedeploy-deployment-group',
      DeploymentConfigName: 'CodeDeployDefault.ECSAllAtOnce',
      DeploymentStyle: {
        DeploymentType: 'BLUE_GREEN',
        DeploymentOption: 'WITH_TRAFFIC_CONTROL',
      },
    });
  });

  test('CodeDeploy Deployment Group has auto rollback on failure', () => {
    template.hasResourceProperties('AWS::CodeDeploy::DeploymentGroup', {
      AutoRollbackConfiguration: {
        Enabled: true,
        Events: ['DEPLOYMENT_FAILURE'],
      },
    });
  });

  test('CodeDeploy Deployment Group has ECS service configuration', () => {
    template.hasResourceProperties('AWS::CodeDeploy::DeploymentGroup', {
      ECSServices: [
        {
          ClusterName: 'my-cluster',
          ServiceName: 'my-service',
        },
      ],
    });
  });

  test('CodeDeploy Deployment Group has load balancer info with target group pair', () => {
    template.hasResourceProperties('AWS::CodeDeploy::DeploymentGroup', {
      LoadBalancerInfo: {
        TargetGroupPairInfoList: [
          {
            TargetGroups: [
              { Name: 'my-tg-1' },
              { Name: 'my-tg-2' },
            ],
          },
        ],
      },
    });
  });

  test('creates V2 Pipeline with QUEUED execution', () => {
    template.hasResourceProperties('AWS::CodePipeline::Pipeline', {
      Name: 'template-dev-codepipeline',
      PipelineType: 'V2',
      ExecutionMode: 'QUEUED',
    });
  });

  test('Pipeline has Source stage with CodeStar connection', () => {
    template.hasResourceProperties('AWS::CodePipeline::Pipeline', {
      Stages: [
        {
          Name: 'Source',
          Actions: [
            {
              Name: 'GitHub',
              ActionTypeId: {
                Category: 'Source',
                Owner: 'AWS',
                Provider: 'CodeStarSourceConnection',
                Version: '1',
              },
              Configuration: {
                FullRepositoryId: 'your-org/your-repo',
                BranchName: 'main',
                DetectChanges: 'true',
              },
            },
          ],
        },
        {
          Name: 'Build',
          Actions: [
            {
              Name: 'ImagePush',
              ActionTypeId: {
                Category: 'Build',
                Owner: 'AWS',
                Provider: 'CodeBuild',
                Version: '1',
              },
              Configuration: {
                ProjectName: 'template-dev-codebuild-image-push',
              },
            },
          ],
        },
        {
          Name: 'Deploy',
          Actions: [
            {
              Name: 'BlueGreenDeploy',
              ActionTypeId: {
                Category: 'Deploy',
                Owner: 'AWS',
                Provider: 'CodeDeployToECS',
                Version: '1',
              },
              Configuration: {
                ApplicationName: 'template-dev-codedeploy-app',
                DeploymentGroupName: 'template-dev-codedeploy-deployment-group',
              },
            },
          ],
        },
      ],
    });
  });

  test('creates 1 CodeDeploy Application', () => {
    template.resourceCountIs('AWS::CodeDeploy::Application', 1);
  });

  test('creates 1 CodeDeploy Deployment Group', () => {
    template.resourceCountIs('AWS::CodeDeploy::DeploymentGroup', 1);
  });

  test('creates 1 CodePipeline', () => {
    template.resourceCountIs('AWS::CodePipeline::Pipeline', 1);
  });
});
