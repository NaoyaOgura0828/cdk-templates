import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { devConfig } from '../../config/dev';
import { IamRoleStack } from '../../lib/iamRole';
import { LambdaStack } from '../../lib/lambda';
import { SqsSnsStack } from '../../lib/sqsSns';
import { StepFunctionsStack } from '../../lib/stepFunctions';

const config = devConfig;
const env = { account: config.account, region: config.region };

describe('IamRoleStack', () => {
  const app = new cdk.App();
  const stack = new IamRoleStack(app, 'TestIamRole', { config, env });
  const template = Template.fromStack(stack);

  test('creates Step Functions execution IAM Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-sfn-execution',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: { Service: 'states.amazonaws.com' },
          },
        ],
      },
    });
  });

  test('creates Lambda Process IAM Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-lambda-process',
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

  test('creates Lambda Error Handler IAM Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-lambda-error-handler',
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

  test('creates 3 IAM Roles', () => {
    template.resourceCountIs('AWS::IAM::Role', 3);
  });

  test('creates 3 IAM Managed Policies', () => {
    template.resourceCountIs('AWS::IAM::ManagedPolicy', 3);
  });

  test('SFN execution policy allows Lambda, SQS, SNS, CloudWatch Logs, X-Ray', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'template-dev-iam-policy-sfn-execution',
      PolicyDocument: {
        Statement: [
          {
            Sid: 'AllowInvokeLambda',
            Effect: 'Allow',
            Action: 'lambda:InvokeFunction',
            Resource: '*',
          },
          {
            Sid: 'AllowSqs',
            Effect: 'Allow',
            Action: 'sqs:SendMessage',
            Resource: '*',
          },
          {
            Sid: 'AllowSns',
            Effect: 'Allow',
            Action: 'sns:Publish',
            Resource: '*',
          },
          {
            Sid: 'AllowCloudWatchLogs',
            Effect: 'Allow',
            Action: [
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
            Resource: '*',
          },
          {
            Sid: 'AllowXRay',
            Effect: 'Allow',
            Action: [
              'xray:PutTraceSegments',
              'xray:PutTelemetryRecords',
              'xray:GetSamplingRules',
              'xray:GetSamplingTargets',
            ],
            Resource: '*',
          },
        ],
      },
    });
  });

  test('Lambda process policy allows CloudWatch Logs', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'template-dev-iam-policy-lambda-process',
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
        ],
      },
    });
  });
});

describe('LambdaStack', () => {
  const app = new cdk.App();
  const stack = new LambdaStack(app, 'TestLambda', { config, env });
  const template = Template.fromStack(stack);

  test('creates Process Lambda function', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      FunctionName: 'template-dev-lambda-process',
      Runtime: 'python3.13',
      Handler: 'index.handler',
      MemorySize: 128,
      Timeout: 300,
    });
  });

  test('creates Error Handler Lambda function', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      FunctionName: 'template-dev-lambda-error-handler',
      Runtime: 'python3.13',
      Handler: 'index.handler',
      MemorySize: 128,
      Timeout: 60,
    });
  });

  test('Process Lambda has environment variables', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      FunctionName: 'template-dev-lambda-process',
      Environment: {
        Variables: {
          SYSTEM_NAME: 'template',
          ENV_TYPE: 'dev',
        },
      },
    });
  });

  test('creates 2 Lambda Functions', () => {
    template.resourceCountIs('AWS::Lambda::Function', 2);
  });
});

describe('SqsSnsStack', () => {
  const app = new cdk.App();
  const stack = new SqsSnsStack(app, 'TestSqsSns', { config, env });
  const template = Template.fromStack(stack);

  test('creates main SQS Queue', () => {
    template.hasResourceProperties('AWS::SQS::Queue', {
      QueueName: 'template-dev-sqs-queue',
      VisibilityTimeout: 30,
      MessageRetentionPeriod: 345600,
      ReceiveMessageWaitTimeSeconds: 20,
    });
  });

  test('creates Dead Letter Queue', () => {
    template.hasResourceProperties('AWS::SQS::Queue', {
      QueueName: 'template-dev-sqs-dlq',
      MessageRetentionPeriod: 345600,
    });
  });

  test('main queue has DLQ redrive policy', () => {
    template.hasResourceProperties('AWS::SQS::Queue', {
      QueueName: 'template-dev-sqs-queue',
      RedrivePolicy: {
        maxReceiveCount: 3,
      },
    });
  });

  test('creates 2 SQS Queues', () => {
    template.resourceCountIs('AWS::SQS::Queue', 2);
  });

  test('creates SNS Topic', () => {
    template.hasResourceProperties('AWS::SNS::Topic', {
      TopicName: 'template-dev-sns-notification',
      DisplayName: 'template-dev-sns-notification',
    });
  });

  test('creates 1 SNS Topic', () => {
    template.resourceCountIs('AWS::SNS::Topic', 1);
  });

  test('creates SNS email subscription', () => {
    template.hasResourceProperties('AWS::SNS::Subscription', {
      Protocol: 'email',
      Endpoint: 'admin@example.com',
    });
  });

  test('creates 1 SNS Subscription', () => {
    template.resourceCountIs('AWS::SNS::Subscription', 1);
  });
});

describe('StepFunctionsStack', () => {
  const app = new cdk.App();
  const stack = new StepFunctionsStack(app, 'TestStepFunctions', { config, env });
  const template = Template.fromStack(stack);

  test('creates State Machine with correct name and type', () => {
    template.hasResourceProperties('AWS::StepFunctions::StateMachine', {
      StateMachineName: 'template-dev-sfn-state-machine',
      StateMachineType: 'STANDARD',
    });
  });

  test('State Machine has correct role ARN', () => {
    template.hasResourceProperties('AWS::StepFunctions::StateMachine', {
      RoleArn: 'arn:aws:iam::PLACEHOLDER:role/template-dev-iam-role-sfn-execution',
    });
  });

  test('State Machine has logging configuration', () => {
    template.hasResourceProperties('AWS::StepFunctions::StateMachine', {
      LoggingConfiguration: {
        Level: 'ALL',
        IncludeExecutionData: true,
      },
    });
  });

  test('State Machine has X-Ray tracing enabled', () => {
    template.hasResourceProperties('AWS::StepFunctions::StateMachine', {
      TracingConfiguration: {
        Enabled: true,
      },
    });
  });

  test('State Machine definition contains required states', () => {
    const resources = template.findResources('AWS::StepFunctions::StateMachine');
    const smKey = Object.keys(resources)[0];
    const definitionString = resources[smKey].Properties.DefinitionString;
    const definition = JSON.parse(definitionString);

    expect(definition.StartAt).toBe('ProcessTask');
    expect(definition.States.ProcessTask.Type).toBe('Task');
    expect(definition.States.CheckResult.Type).toBe('Choice');
    expect(definition.States.SendToQueue.Type).toBe('Task');
    expect(definition.States.ErrorHandler.Type).toBe('Task');
    expect(definition.States.NotifySuccess.Type).toBe('Task');
    expect(definition.States.NotifyFailure.Type).toBe('Task');
  });

  test('ProcessTask catches errors and goes to ErrorHandler', () => {
    const resources = template.findResources('AWS::StepFunctions::StateMachine');
    const smKey = Object.keys(resources)[0];
    const definition = JSON.parse(resources[smKey].Properties.DefinitionString);

    expect(definition.States.ProcessTask.Catch).toEqual([
      {
        ErrorEquals: ['States.ALL'],
        Next: 'ErrorHandler',
        ResultPath: '$.error',
      },
    ]);
  });

  test('creates CloudWatch Logs log group', () => {
    template.hasResourceProperties('AWS::Logs::LogGroup', {
      LogGroupName: '/aws/vendedlogs/states/template-dev-sfn-state-machine',
      RetentionInDays: 30,
    });
  });

  test('creates 1 State Machine', () => {
    template.resourceCountIs('AWS::StepFunctions::StateMachine', 1);
  });

  test('creates 1 Log Group', () => {
    template.resourceCountIs('AWS::Logs::LogGroup', 1);
  });
});
