import * as cdk from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface LambdaStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class LambdaStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: LambdaStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    const processRoleArn = n.roleArn(config.account, n.lambdaProcessRoleName);
    const errorHandlerRoleArn = n.roleArn(config.account, n.lambdaErrorHandlerRoleName);

    // Process Lambda
    new lambda.CfnFunction(this, 'ProcessFunction', {
      functionName: n.processFunctionName,
      description: n.processFunctionName,
      runtime: config.processFunction.runtime,
      handler: config.processFunction.handler,
      memorySize: config.processFunction.memorySize,
      timeout: config.processFunction.timeout,
      role: processRoleArn,
      code: {
        zipFile: [
          'def handler(event, context):',
          '    print("Processing:", event)',
          '    return {"statusCode": 200, "body": "OK"}',
        ].join('\n'),
      },
      environment: {
        variables: {
          SYSTEM_NAME: n.sys,
          ENV_TYPE: config.envType,
        },
      },
      tags: [
        { key: 'Name', value: n.processFunctionName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Error Handler Lambda
    new lambda.CfnFunction(this, 'ErrorHandlerFunction', {
      functionName: n.errorHandlerFunctionName,
      description: n.errorHandlerFunctionName,
      runtime: config.errorHandlerFunction.runtime,
      handler: config.errorHandlerFunction.handler,
      memorySize: config.errorHandlerFunction.memorySize,
      timeout: config.errorHandlerFunction.timeout,
      role: errorHandlerRoleArn,
      code: {
        zipFile: [
          'def handler(event, context):',
          '    print("Error:", event)',
          '    return {"statusCode": 500, "body": "Error handled"}',
        ].join('\n'),
      },
      environment: {
        variables: {
          SYSTEM_NAME: n.sys,
          ENV_TYPE: config.envType,
        },
      },
      tags: [
        { key: 'Name', value: n.errorHandlerFunctionName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
