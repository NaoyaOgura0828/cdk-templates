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

    // Lambda execution role for Cognito triggers
    const lambdaTriggerRole = new iam.Role(this, 'LambdaCognitoTrigger', {
      roleName: n.lambdaTriggerRoleName,
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName(
          'service-role/AWSLambdaBasicExecutionRole',
        ),
      ],
    });

    new iam.ManagedPolicy(this, 'LambdaCognitoTriggerPolicy', {
      managedPolicyName: n.lambdaTriggerPolicyName,
      roles: [lambdaTriggerRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowCloudWatchLogs',
          actions: [
            'logs:CreateLogGroup',
            'logs:CreateLogStream',
            'logs:PutLogEvents',
          ],
          resources: ['*'],
        }),
        new iam.PolicyStatement({
          sid: 'AllowSesSendEmail',
          actions: [
            'ses:SendEmail',
            'ses:SendRawEmail',
          ],
          resources: ['*'],
        }),
      ],
    });

    cdk.Tags.of(this).add('Name', id);
    cdk.Tags.of(this).add('SystemName', n.sys);
    cdk.Tags.of(this).add('EnvType', config.envType);
  }
}
