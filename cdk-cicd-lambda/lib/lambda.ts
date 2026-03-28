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

    const imageUri = n.ecrRepoUri(
      config.account,
      config.region,
      config.ecrRepositoryName,
    ) + `:${config.lambdaImageTag}`;

    const roleArn = n.roleArn(config.account, n.lambdaExecutionRoleName);

    new lambda.CfnFunction(this, 'LambdaHelloworld', {
      functionName: n.lambdaFunctionName,
      description: n.lambdaFunctionName,
      packageType: 'Image',
      code: {
        imageUri,
      },
      architectures: ['x86_64'],
      memorySize: config.lambdaMemorySize,
      timeout: config.lambdaTimeout,
      role: roleArn,
      environment: {
        variables: {
          SYSTEM_NAME: n.sys,
          ENV_TYPE: config.envType,
        },
      },
      tags: [
        { key: 'Name', value: n.lambdaFunctionName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
