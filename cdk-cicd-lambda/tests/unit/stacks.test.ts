import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { devConfig } from '../../config/dev';
import { IamRoleStack } from '../../lib/iamRole';
import { EcrStack } from '../../lib/ecr';
import { LambdaStack } from '../../lib/lambda';
import { S3Stack } from '../../lib/s3';
import { CicdStack } from '../../lib/cicd';

const config = devConfig;
const env = { account: config.account, region: config.region };

describe('IamRoleStack', () => {
  const app = new cdk.App();
  const stack = new IamRoleStack(app, 'TestIamRole', { config, env });
  const template = Template.fromStack(stack);

  test('creates CodeBuild IAM Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-codebuild',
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

  test('creates EventBridge CodePipeline IAM Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-eventbridge-codepipeline',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: { Service: 'events.amazonaws.com' },
          },
        ],
      },
    });
  });

  test('creates Lambda Execution IAM Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-lambda-helloworld',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: { Service: 'lambda.amazonaws.com' },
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

  test('CodeBuild policy allows CloudWatch Logs, ECR, Lambda, S3', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'template-dev-iam-policy-codebuild',
      PolicyDocument: {
        Statement: [
          {
            Sid: 'AllowCloudWatchLogs',
            Effect: 'Allow',
            Action: [
              'logs:CreateLogGroup',
              'logs:CreateLogStream',
              'logs:PutLogEvents',
            ],
            Resource: '*',
          },
          {
            Sid: 'AllowEcr',
            Effect: 'Allow',
            Action: 'ecr:DescribeImages',
            Resource: '*',
          },
          {
            Sid: 'AllowLambda',
            Effect: 'Allow',
            Action: 'lambda:UpdateFunctionCode',
            Resource: '*',
          },
          {
            Sid: 'AllowS3',
            Effect: 'Allow',
            Action: 's3:GetObject',
            Resource: '*',
          },
        ],
      },
    });
  });
});

describe('EcrStack', () => {
  const app = new cdk.App();
  const stack = new EcrStack(app, 'TestEcr', { config, env });
  const template = Template.fromStack(stack);

  test('creates ECR Repository', () => {
    template.hasResourceProperties('AWS::ECR::Repository', {
      RepositoryName: 'helloworld',
      ImageTagMutability: 'MUTABLE',
      ImageScanningConfiguration: {
        ScanOnPush: false,
      },
    });
  });

  test('has lifecycle policy', () => {
    template.hasResourceProperties('AWS::ECR::Repository', {
      LifecyclePolicy: {
        LifecyclePolicyText: JSON.stringify({
          rules: [
            {
              rulePriority: 1,
              description: 'Delete more than 5 images',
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

describe('LambdaStack', () => {
  const app = new cdk.App();
  const stack = new LambdaStack(app, 'TestLambda', { config, env });
  const template = Template.fromStack(stack);

  test('creates Lambda function with container image', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      FunctionName: 'template-dev-lambda-helloworld',
      PackageType: 'Image',
      MemorySize: 128,
      Timeout: 900,
      Architectures: ['x86_64'],
    });
  });

  test('Lambda has correct image URI', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      Code: {
        ImageUri: '000000000000.dkr.ecr.ap-northeast-1.amazonaws.com/helloworld:template',
      },
    });
  });

  test('Lambda has environment variables', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      Environment: {
        Variables: {
          SYSTEM_NAME: 'template',
          ENV_TYPE: 'dev',
        },
      },
    });
  });

  test('creates 1 Lambda Function', () => {
    template.resourceCountIs('AWS::Lambda::Function', 1);
  });
});

describe('S3Stack', () => {
  const app = new cdk.App();
  const stack = new S3Stack(app, 'TestS3', { config, env });
  const template = Template.fromStack(stack);

  test('creates S3 Bucket with correct name', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 'template-dev-s3-artifact-000000000000-ap-northeast-1',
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

  test('creates 1 S3 Bucket', () => {
    template.resourceCountIs('AWS::S3::Bucket', 1);
  });
});

describe('CicdStack', () => {
  const app = new cdk.App();
  const stack = new CicdStack(app, 'TestCicd', { config, env });
  const template = Template.fromStack(stack);

  test('creates CodeBuild Project', () => {
    template.hasResourceProperties('AWS::CodeBuild::Project', {
      Name: 'template-dev-codebuild-lambda-helloworld',
      Environment: {
        Image: 'aws/codebuild/standard:7.0',
        ComputeType: 'BUILD_GENERAL1_SMALL',
        Type: 'LINUX_CONTAINER',
        PrivilegedMode: true,
      },
    });
  });

  test('CodeBuild has ECR_REPOSITORY_NAME environment variable', () => {
    template.hasResourceProperties('AWS::CodeBuild::Project', {
      Environment: {
        EnvironmentVariables: [
          { Name: 'ECR_REPOSITORY_NAME', Type: 'PLAINTEXT', Value: 'helloworld' },
          { Name: 'RELEASE_IMAGE_TAG', Type: 'PLAINTEXT', Value: 'template' },
        ],
      },
    });
  });

  test('creates CodePipeline', () => {
    template.hasResourceProperties('AWS::CodePipeline::Pipeline', {
      Name: 'template-dev-codepipeline-lambda-helloworld',
    });
  });

  test('CodePipeline has Source stage with ECR provider', () => {
    template.hasResourceProperties('AWS::CodePipeline::Pipeline', {
      Stages: [
        {
          Name: 'Source',
          Actions: [
            {
              Name: 'Source',
              ActionTypeId: {
                Category: 'Source',
                Owner: 'AWS',
                Provider: 'ECR',
                Version: '1',
              },
              Configuration: {
                RepositoryName: 'helloworld',
                ImageTag: 'template',
              },
            },
          ],
        },
        {
          Name: 'Deploy',
          Actions: [
            {
              Name: 'Deploy',
              ActionTypeId: {
                Category: 'Build',
                Owner: 'AWS',
                Provider: 'CodeBuild',
                Version: '1',
              },
            },
          ],
        },
      ],
    });
  });

  test('creates EventBridge Rule', () => {
    template.hasResourceProperties('AWS::Events::Rule', {
      Name: 'template-dev-eventbridge-codepipeline-helloworld',
      State: 'ENABLED',
      EventPattern: {
        source: ['aws.ecr'],
        'detail-type': ['ECR Image Action'],
        detail: {
          'action-type': ['PUSH'],
          'repository-name': ['helloworld'],
          'image-tag': ['template'],
          result: ['SUCCESS'],
        },
      },
    });
  });

  test('EventBridge targets CodePipeline', () => {
    template.hasResourceProperties('AWS::Events::Rule', {
      Targets: [
        {
          Id: 'template-dev-codepipeline-lambda-helloworld',
          Arn: 'arn:aws:codepipeline:ap-northeast-1:000000000000:template-dev-codepipeline-lambda-helloworld',
        },
      ],
    });
  });

  test('creates 1 CodeBuild Project', () => {
    template.resourceCountIs('AWS::CodeBuild::Project', 1);
  });

  test('creates 1 CodePipeline', () => {
    template.resourceCountIs('AWS::CodePipeline::Pipeline', 1);
  });

  test('creates 1 EventBridge Rule', () => {
    template.resourceCountIs('AWS::Events::Rule', 1);
  });
});
