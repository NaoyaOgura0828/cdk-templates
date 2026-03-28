import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { IamRoleStack } from '../../lib/iamRole';
import { S3Stack } from '../../lib/s3';
import { SqsStack } from '../../lib/sqs';
import { EventDrivenStack } from '../../lib/eventDriven';
import { EnvironmentConfig } from '../../config/types';

const baseConfig: EnvironmentConfig = {
  envType: 'dev',
  account: '123456789012',
  region: 'ap-northeast-1',
  sourceBucketSuffix: 'incoming',
  enableProcessedBucket: true,
  enableVersioning: true,
  eventPrefix: 'uploads/',
  eventSuffix: '.csv',
  processingMode: 'sqs-lambda',
  lambdaRuntime: 'nodejs20.x',
  lambdaHandler: 'index.handler',
  lambdaMemorySize: 256,
  lambdaTimeout: 60,
  lambdaBatchSize: 10,
  sqsVisibilityTimeout: 300,
  sqsMessageRetentionPeriod: 345600,
  sqsDlqMaxReceiveCount: 3,
  enableXRay: true,
};

const env = { account: baseConfig.account, region: baseConfig.region };

describe('IamRoleStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new IamRoleStack(app, 'TestIamRole', { config: baseConfig, env });
    template = Template.fromStack(stack);
  });

  test('creates Lambda execution role with correct assume role policy', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 's3ev-dev-iam-role-lambda-exec',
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

  test('creates managed policy with S3 GetObject permission', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 's3ev-dev-iam-policy-lambda-exec',
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Sid: 'AllowS3GetObject',
            Action: 's3:GetObject',
          }),
        ]),
      },
    });
  });

  test('creates managed policy with XRay permission when enabled', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Sid: 'AllowXRay',
          }),
        ]),
      },
    });
  });

  test('creates managed policy with SQS consume permission in sqs-lambda mode', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Sid: 'AllowSqsConsume',
            Action: [
              'sqs:ReceiveMessage',
              'sqs:DeleteMessage',
              'sqs:GetQueueAttributes',
            ],
          }),
        ]),
      },
    });
  });

  test('omits SQS consume permission in lambda-direct mode', () => {
    const app = new cdk.App();
    const directConfig: EnvironmentConfig = { ...baseConfig, processingMode: 'lambda-direct' };
    const stack = new IamRoleStack(app, 'TestIamRoleDirect', { config: directConfig, env });
    const directTemplate = Template.fromStack(stack);

    const policies = directTemplate.findResources('AWS::IAM::ManagedPolicy');
    const policyLogicalIds = Object.keys(policies);
    for (const logicalId of policyLogicalIds) {
      const statements = policies[logicalId].Properties.PolicyDocument.Statement;
      const hasSqsConsume = statements.some(
        (s: Record<string, unknown>) => s.Sid === 'AllowSqsConsume',
      );
      expect(hasSqsConsume).toBe(false);
    }
  });
});

describe('S3Stack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new S3Stack(app, 'TestS3', { config: baseConfig, env });
    template = Template.fromStack(stack);
  });

  test('creates source bucket with versioning enabled', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 's3ev-dev-s3-source-incoming-123456789012',
      VersioningConfiguration: { Status: 'Enabled' },
    });
  });

  test('creates source bucket with S3-managed encryption', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 's3ev-dev-s3-source-incoming-123456789012',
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

  test('creates source bucket with public access blocked', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 's3ev-dev-s3-source-incoming-123456789012',
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    });
  });

  test('creates processed bucket when enabled', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 's3ev-dev-s3-processed-123456789012',
    });
  });

  test('does not create processed bucket when disabled', () => {
    const app = new cdk.App();
    const noProcessedConfig: EnvironmentConfig = { ...baseConfig, enableProcessedBucket: false };
    const stack = new S3Stack(app, 'TestS3NoProcessed', { config: noProcessedConfig, env });
    const noProcessedTemplate = Template.fromStack(stack);

    noProcessedTemplate.resourceCountIs('AWS::S3::Bucket', 1);
  });
});

describe('SqsStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new SqsStack(app, 'TestSqs', { config: baseConfig, env });
    template = Template.fromStack(stack);
  });

  test('creates main queue with correct name and visibility timeout', () => {
    template.hasResourceProperties('AWS::SQS::Queue', {
      QueueName: 's3ev-dev-sqs-event-queue',
      VisibilityTimeout: 300,
    });
  });

  test('creates dead letter queue', () => {
    template.hasResourceProperties('AWS::SQS::Queue', {
      QueueName: 's3ev-dev-sqs-event-dlq',
    });
  });

  test('configures dead letter queue with maxReceiveCount', () => {
    template.hasResourceProperties('AWS::SQS::Queue', {
      QueueName: 's3ev-dev-sqs-event-queue',
      RedrivePolicy: Match.objectLike({
        maxReceiveCount: 3,
      }),
    });
  });

  test('creates queue policy allowing EventBridge', () => {
    template.hasResourceProperties('AWS::SQS::QueuePolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Sid: 'AllowEventBridgeSendMessage',
            Effect: 'Allow',
            Principal: { Service: 'events.amazonaws.com' },
            Action: 'sqs:SendMessage',
          }),
        ]),
      },
    });
  });
});

describe('EventDrivenStack (sqs-lambda mode)', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new EventDrivenStack(app, 'TestEventDriven', { config: baseConfig, env });
    template = Template.fromStack(stack);
  });

  test('creates Lambda function with correct runtime and memory', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      FunctionName: 's3ev-dev-lambda-s3-processor',
      Runtime: 'nodejs20.x',
      Handler: 'index.handler',
      MemorySize: 256,
      Timeout: 60,
    });
  });

  test('creates Lambda function with X-Ray tracing enabled', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      TracingConfig: { Mode: 'Active' },
    });
  });

  test('creates Lambda function with environment variables', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      Environment: {
        Variables: Match.objectLike({
          SOURCE_BUCKET: 's3ev-dev-s3-source-incoming-123456789012',
          PROCESSED_BUCKET: 's3ev-dev-s3-processed-123456789012',
        }),
      },
    });
  });

  test('creates EventBridge rule targeting SQS', () => {
    template.hasResourceProperties('AWS::Events::Rule', {
      Name: 's3ev-dev-eventbridge-s3-object-created',
      State: 'ENABLED',
      Targets: [
        {
          Id: 'SqsTarget',
          Arn: 'arn:aws:sqs:ap-northeast-1:123456789012:s3ev-dev-sqs-event-queue',
        },
      ],
    });
  });

  test('creates SQS event source mapping for Lambda', () => {
    template.hasResourceProperties('AWS::Lambda::EventSourceMapping', {
      EventSourceArn: 'arn:aws:sqs:ap-northeast-1:123456789012:s3ev-dev-sqs-event-queue',
      BatchSize: 10,
      Enabled: true,
    });
  });

  test('creates CloudWatch log group for Lambda', () => {
    template.hasResourceProperties('AWS::Logs::LogGroup', {
      LogGroupName: '/aws/lambda/s3ev-dev-lambda-s3-processor',
    });
  });
});

describe('EventDrivenStack (lambda-direct mode)', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const directConfig: EnvironmentConfig = { ...baseConfig, processingMode: 'lambda-direct' };
    const stack = new EventDrivenStack(app, 'TestEventDrivenDirect', { config: directConfig, env });
    template = Template.fromStack(stack);
  });

  test('creates EventBridge rule targeting Lambda directly', () => {
    template.hasResourceProperties('AWS::Events::Rule', {
      Name: 's3ev-dev-eventbridge-s3-object-created',
      Targets: [
        {
          Id: 'LambdaTarget',
          Arn: 'arn:aws:lambda:ap-northeast-1:123456789012:function:s3ev-dev-lambda-s3-processor',
        },
      ],
    });
  });

  test('creates Lambda permission for EventBridge invocation', () => {
    template.hasResourceProperties('AWS::Lambda::Permission', {
      Action: 'lambda:InvokeFunction',
      FunctionName: 's3ev-dev-lambda-s3-processor',
      Principal: 'events.amazonaws.com',
    });
  });

  test('does not create SQS event source mapping', () => {
    template.resourceCountIs('AWS::Lambda::EventSourceMapping', 0);
  });
});
