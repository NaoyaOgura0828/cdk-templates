import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as logs from 'aws-cdk-lib/aws-logs';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface ApiGatewayStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class ApiGatewayStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: ApiGatewayStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    const functionName = n.lambdaFunctionName(config.lambda.functionName);
    const lambdaArn = `arn:aws:lambda:${config.region}:${config.account}:function:${functionName}`;

    // REST API
    const restApi = new apigateway.CfnRestApi(this, 'RestApi', {
      name: n.restApiName,
      description: n.restApiName,
      endpointConfiguration: {
        types: [config.apiGateway.endpointType],
      },
      tags: [
        { key: 'Name', value: n.restApiName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Resource: /{proxy+}
    const proxyResource = new apigateway.CfnResource(this, 'ProxyResource', {
      restApiId: restApi.ref,
      parentId: restApi.attrRootResourceId,
      pathPart: '{proxy+}',
    });

    // CORS: OPTIONS method on /{proxy+}
    new apigateway.CfnMethod(this, 'OptionsMethod', {
      restApiId: restApi.ref,
      resourceId: proxyResource.ref,
      httpMethod: 'OPTIONS',
      authorizationType: 'NONE',
      methodResponses: [
        {
          statusCode: '200',
          responseParameters: {
            'method.response.header.Access-Control-Allow-Headers': true,
            'method.response.header.Access-Control-Allow-Methods': true,
            'method.response.header.Access-Control-Allow-Origin': true,
          },
        },
      ],
      integration: {
        type: 'MOCK',
        requestTemplates: {
          'application/json': '{"statusCode": 200}',
        },
        integrationResponses: [
          {
            statusCode: '200',
            responseParameters: {
              'method.response.header.Access-Control-Allow-Headers':
                "'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token'",
              'method.response.header.Access-Control-Allow-Methods':
                "'GET,POST,PUT,DELETE,OPTIONS'",
              'method.response.header.Access-Control-Allow-Origin': "'*'",
            },
          },
        ],
      },
    });

    // Method: ANY with Lambda proxy integration on /{proxy+}
    const methodProps: apigateway.CfnMethodProps = {
      restApiId: restApi.ref,
      resourceId: proxyResource.ref,
      httpMethod: 'ANY',
      authorizationType: config.apiGateway.cognitoUserPoolArn
        ? 'COGNITO_USER_POOLS'
        : 'NONE',
      ...(config.apiGateway.cognitoUserPoolArn
        ? {
            authorizerId: (() => {
              const authorizer = new apigateway.CfnAuthorizer(
                this,
                'CognitoAuthorizer',
                {
                  restApiId: restApi.ref,
                  name: `${n.prefix}-cognito-authorizer`,
                  type: 'COGNITO_USER_POOLS',
                  identitySource: 'method.request.header.Authorization',
                  providerArns: [config.apiGateway.cognitoUserPoolArn!],
                },
              );
              return authorizer.ref;
            })(),
          }
        : {}),
      ...(config.apiGateway.enableApiKey ? { apiKeyRequired: true } : {}),
      integration: {
        type: 'AWS_PROXY',
        integrationHttpMethod: 'POST',
        uri: `arn:aws:apigateway:${config.region}:lambda:path/2015-03-31/functions/${lambdaArn}/invocations`,
      },
    };

    const anyMethod = new apigateway.CfnMethod(this, 'AnyMethod', methodProps);

    // Deployment
    const deployment = new apigateway.CfnDeployment(this, 'Deployment', {
      restApiId: restApi.ref,
    });
    deployment.addDependency(anyMethod);

    // Access Log Group (optional)
    let accessLogGroupArn: string | undefined;
    if (config.apiGateway.enableAccessLogging) {
      const logGroup = new logs.CfnLogGroup(this, 'AccessLogGroup', {
        logGroupName: `/aws/apigateway/${n.restApiName}`,
        retentionInDays: 30,
        tags: [
          { key: 'Name', value: `/aws/apigateway/${n.restApiName}` },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });
      accessLogGroupArn = logGroup.attrArn;
    }

    // Stage
    const stage = new apigateway.CfnStage(this, 'Stage', {
      restApiId: restApi.ref,
      deploymentId: deployment.ref,
      stageName: config.apiGateway.stageName,
      description: `${n.restApiName} ${config.apiGateway.stageName} stage`,
      ...(accessLogGroupArn
        ? {
            accessLogSetting: {
              destinationArn: accessLogGroupArn,
              format: JSON.stringify({
                requestId: '$context.requestId',
                ip: '$context.identity.sourceIp',
                caller: '$context.identity.caller',
                user: '$context.identity.user',
                requestTime: '$context.requestTime',
                httpMethod: '$context.httpMethod',
                resourcePath: '$context.resourcePath',
                status: '$context.status',
                protocol: '$context.protocol',
                responseLength: '$context.responseLength',
              }),
            },
          }
        : {}),
      methodSettings: [
        {
          httpMethod: '*',
          resourcePath: '/*',
          metricsEnabled: true,
          dataTraceEnabled: config.envType === 'dev',
          throttlingBurstLimit: config.apiGateway.throttleBurstLimit,
          throttlingRateLimit: config.apiGateway.throttleRateLimit,
        },
      ],
      tags: [
        { key: 'Name', value: `${n.restApiName}-${config.apiGateway.stageName}` },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Usage Plan + API Key (optional)
    if (config.apiGateway.enableApiKey) {
      const usagePlan = new apigateway.CfnUsagePlan(this, 'UsagePlan', {
        usagePlanName: n.usagePlanName,
        description: n.usagePlanName,
        apiStages: [
          {
            apiId: restApi.ref,
            stage: stage.ref,
          },
        ],
        throttle: {
          burstLimit: config.apiGateway.throttleBurstLimit,
          rateLimit: config.apiGateway.throttleRateLimit,
        },
        tags: [
          { key: 'Name', value: n.usagePlanName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      const apiKey = new apigateway.CfnApiKey(this, 'ApiKey', {
        name: n.apiKeyName,
        description: n.apiKeyName,
        enabled: true,
        stageKeys: [
          {
            restApiId: restApi.ref,
            stageName: stage.ref,
          },
        ],
        tags: [
          { key: 'Name', value: n.apiKeyName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      new apigateway.CfnUsagePlanKey(this, 'UsagePlanKey', {
        keyId: apiKey.ref,
        keyType: 'API_KEY',
        usagePlanId: usagePlan.ref,
      });
    }
  }
}
