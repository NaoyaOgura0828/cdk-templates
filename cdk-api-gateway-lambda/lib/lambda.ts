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

    const functionName = n.lambdaFunctionName(config.lambda.functionName);
    const roleArn = n.roleArn(config.account, n.lambdaExecutionRoleName);

    const cfnFunction = new lambda.CfnFunction(this, 'LambdaFunction', {
      functionName,
      description: functionName,
      runtime: config.lambda.runtime,
      handler: config.lambda.handler,
      code: {
        zipFile: [
          'def handler(event, context):',
          '    return {"statusCode": 200, "body": "Hello from Lambda"}',
        ].join('\n'),
      },
      architectures: ['x86_64'],
      memorySize: config.lambda.memorySize,
      timeout: config.lambda.timeout,
      role: roleArn,
      environment: {
        variables: {
          SYSTEM_NAME: n.sys,
          ENV_TYPE: config.envType,
          ...config.lambda.environmentVariables,
        },
      },
      ...(config.lambda.enableXRay
        ? { tracingConfig: { mode: 'Active' } }
        : {}),
      ...(config.lambda.reservedConcurrency !== undefined
        ? { reservedConcurrentExecutions: config.lambda.reservedConcurrency }
        : {}),
      tags: [
        { key: 'Name', value: functionName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Lambda Permission: Allow API Gateway to invoke
    new lambda.CfnPermission(this, 'ApiGatewayInvokePermission', {
      action: 'lambda:InvokeFunction',
      functionName: cfnFunction.ref,
      principal: 'apigateway.amazonaws.com',
      sourceArn: `arn:aws:execute-api:${config.region}:${config.account}:*`,
    });
  }
}
