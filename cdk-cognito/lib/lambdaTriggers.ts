import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface LambdaTriggersStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class LambdaTriggersStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: LambdaTriggersStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);
    const roleArn = n.lambdaTriggerRoleArn(config.account);

    // Pre Sign-up Lambda
    if (config.triggers.enablePreSignUp) {
      new lambda.CfnFunction(this, 'PreSignUp', {
        functionName: n.preSignUpFunctionName,
        runtime: config.lambda.runtime,
        handler: 'index.handler',
        role: roleArn,
        memorySize: config.lambda.memorySize,
        timeout: config.lambda.timeout,
        code: {
          zipFile: [
            'exports.handler = async (event) => {',
            '  // Auto-confirm user for dev; customize validation logic as needed',
            '  event.response.autoConfirmUser = true;',
            '  event.response.autoVerifyEmail = true;',
            '  return event;',
            '};',
          ].join('\n'),
        },
        tags: [
          { key: 'Name', value: n.preSignUpFunctionName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });
    }

    // Post Confirmation Lambda
    if (config.triggers.enablePostConfirmation) {
      new lambda.CfnFunction(this, 'PostConfirmation', {
        functionName: n.postConfirmationFunctionName,
        runtime: config.lambda.runtime,
        handler: 'index.handler',
        role: roleArn,
        memorySize: config.lambda.memorySize,
        timeout: config.lambda.timeout,
        code: {
          zipFile: [
            'exports.handler = async (event) => {',
            '  // Post-signup actions (e.g., add user to a group, send welcome notification)',
            '  console.log("User confirmed:", event.userName);',
            '  return event;',
            '};',
          ].join('\n'),
        },
        tags: [
          { key: 'Name', value: n.postConfirmationFunctionName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });
    }

    // Custom Message Lambda
    if (config.triggers.enableCustomMessage) {
      new lambda.CfnFunction(this, 'CustomMessage', {
        functionName: n.customMessageFunctionName,
        runtime: config.lambda.runtime,
        handler: 'index.handler',
        role: roleArn,
        memorySize: config.lambda.memorySize,
        timeout: config.lambda.timeout,
        code: {
          zipFile: [
            'exports.handler = async (event) => {',
            '  // Customize email/SMS templates based on trigger source',
            '  if (event.triggerSource === "CustomMessage_SignUp") {',
            '    event.response.emailSubject = "Welcome! Verify your account";',
            '    event.response.emailMessage = `Your verification code is ${event.request.codeParameter}`;',
            '  }',
            '  return event;',
            '};',
          ].join('\n'),
        },
        tags: [
          { key: 'Name', value: n.customMessageFunctionName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });
    }

    cdk.Tags.of(this).add('Name', id);
    cdk.Tags.of(this).add('SystemName', n.sys);
    cdk.Tags.of(this).add('EnvType', config.envType);
  }
}
