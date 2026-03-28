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

    // Lambda Execution Role
    const lambdaRole = new iam.Role(this, 'LambdaExecution', {
      roleName: n.lambdaExecutionRoleName,
      description: n.lambdaExecutionRoleName,
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
    });
    cdk.Tags.of(lambdaRole).add('Name', n.lambdaExecutionRoleName);
    cdk.Tags.of(lambdaRole).add('SystemName', n.sys);
    cdk.Tags.of(lambdaRole).add('EnvType', config.envType);

    const lambdaPolicyStatements: iam.PolicyStatement[] = [
      new iam.PolicyStatement({
        sid: 'AllowCloudWatchLogs',
        actions: [
          'logs:CreateLogGroup',
          'logs:CreateLogStream',
          'logs:PutLogEvents',
        ],
        resources: ['*'],
      }),
    ];

    // DynamoDB permissions (optional, for example CRUD)
    lambdaPolicyStatements.push(
      new iam.PolicyStatement({
        sid: 'AllowDynamoDB',
        actions: [
          'dynamodb:GetItem',
          'dynamodb:PutItem',
          'dynamodb:UpdateItem',
          'dynamodb:DeleteItem',
          'dynamodb:Query',
          'dynamodb:Scan',
        ],
        resources: ['*'],
      }),
    );

    // X-Ray permissions (optional)
    if (config.lambda.enableXRay) {
      lambdaPolicyStatements.push(
        new iam.PolicyStatement({
          sid: 'AllowXRay',
          actions: [
            'xray:PutTraceSegments',
            'xray:PutTelemetryRecords',
          ],
          resources: ['*'],
        }),
      );
    }

    new iam.ManagedPolicy(this, 'LambdaExecutionPolicy', {
      managedPolicyName: n.lambdaExecutionPolicyName,
      description: n.lambdaExecutionPolicyName,
      roles: [lambdaRole],
      statements: lambdaPolicyStatements,
    });

    // API Gateway CloudWatch Role
    const apigwRole = new iam.Role(this, 'ApiGatewayCloudWatch', {
      roleName: n.apiGatewayCloudWatchRoleName,
      description: n.apiGatewayCloudWatchRoleName,
      assumedBy: new iam.ServicePrincipal('apigateway.amazonaws.com'),
    });
    cdk.Tags.of(apigwRole).add('Name', n.apiGatewayCloudWatchRoleName);
    cdk.Tags.of(apigwRole).add('SystemName', n.sys);
    cdk.Tags.of(apigwRole).add('EnvType', config.envType);

    new iam.ManagedPolicy(this, 'ApiGatewayCloudWatchPolicy', {
      managedPolicyName: n.apiGatewayCloudWatchPolicyName,
      description: n.apiGatewayCloudWatchPolicyName,
      roles: [apigwRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowCloudWatchLogs',
          actions: [
            'logs:CreateLogGroup',
            'logs:CreateLogStream',
            'logs:DescribeLogGroups',
            'logs:DescribeLogStreams',
            'logs:PutLogEvents',
            'logs:GetLogEvents',
            'logs:FilterLogEvents',
          ],
          resources: ['*'],
        }),
      ],
    });
  }
}
