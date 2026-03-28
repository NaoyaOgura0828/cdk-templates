import * as cdk from 'aws-cdk-lib';
import * as sfn from 'aws-cdk-lib/aws-stepfunctions';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface StepFunctionsStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class StepFunctionsStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: StepFunctionsStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    const sfnRoleArn = n.roleArn(config.account, n.sfnExecutionRoleName);
    const processFunctionArn = n.lambdaArn(config.account, config.region, n.processFunctionName);
    const errorHandlerFunctionArn = n.lambdaArn(config.account, config.region, n.errorHandlerFunctionName);
    const queueUrl = n.queueUrl(config.account, config.region, n.queueName);
    const topicArn = n.topicArn(config.account, config.region, n.topicName);

    // State machine definition
    const definition = {
      Comment: 'Step Functions workflow with Lambda, SQS, and SNS',
      StartAt: 'ProcessTask',
      States: {
        ProcessTask: {
          Type: 'Task',
          Resource: 'arn:aws:states:::lambda:invoke',
          Parameters: {
            FunctionName: processFunctionArn,
            'Payload.$': '$',
          },
          ResultPath: '$.processResult',
          Catch: [
            {
              ErrorEquals: ['States.ALL'],
              Next: 'ErrorHandler',
              ResultPath: '$.error',
            },
          ],
          Next: 'CheckResult',
        },
        CheckResult: {
          Type: 'Choice',
          Choices: [
            {
              Variable: '$.processResult.Payload.statusCode',
              NumericEquals: 200,
              Next: 'SendToQueue',
            },
          ],
          Default: 'ErrorHandler',
        },
        SendToQueue: {
          Type: 'Task',
          Resource: 'arn:aws:states:::sqs:sendMessage',
          Parameters: {
            QueueUrl: queueUrl,
            'MessageBody.$': '$.processResult.Payload',
          },
          ResultPath: '$.sqsResult',
          Next: 'NotifySuccess',
        },
        NotifySuccess: {
          Type: 'Task',
          Resource: 'arn:aws:states:::sns:publish',
          Parameters: {
            TopicArn: topicArn,
            Message: 'Step Functions execution completed successfully.',
            Subject: `[${n.prefix}] Execution Success`,
          },
          End: true,
        },
        ErrorHandler: {
          Type: 'Task',
          Resource: 'arn:aws:states:::lambda:invoke',
          Parameters: {
            FunctionName: errorHandlerFunctionArn,
            'Payload.$': '$',
          },
          ResultPath: '$.errorHandlerResult',
          Next: 'NotifyFailure',
        },
        NotifyFailure: {
          Type: 'Task',
          Resource: 'arn:aws:states:::sns:publish',
          Parameters: {
            TopicArn: topicArn,
            Message: 'Step Functions execution failed. See error handler output.',
            Subject: `[${n.prefix}] Execution Failure`,
          },
          End: true,
        },
      },
    };

    // CloudWatch Logs log group
    const logGroup = new logs.LogGroup(this, 'SfnLogGroup', {
      logGroupName: n.sfnLogGroupName,
      retention: logs.RetentionDays.ONE_MONTH,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    cdk.Tags.of(logGroup).add('Name', n.sfnLogGroupName);
    cdk.Tags.of(logGroup).add('SystemName', n.sys);
    cdk.Tags.of(logGroup).add('EnvType', config.envType);

    const logGroupArn = n.logGroupArn(config.account, config.region, n.sfnLogGroupName);

    // State Machine (L1)
    const stateMachine = new sfn.CfnStateMachine(this, 'StateMachine', {
      stateMachineName: n.stateMachineName,
      stateMachineType: 'STANDARD',
      roleArn: sfnRoleArn,
      definitionString: JSON.stringify(definition),
      loggingConfiguration: {
        level: config.sfnLoggingLevel,
        includeExecutionData: config.sfnIncludeExecutionData,
        destinations: [
          {
            cloudWatchLogsLogGroup: {
              logGroupArn,
            },
          },
        ],
      },
      tracingConfiguration: {
        enabled: config.sfnEnableXRayTracing,
      },
      tags: [
        { key: 'Name', value: n.stateMachineName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    stateMachine.node.addDependency(logGroup);
  }
}
