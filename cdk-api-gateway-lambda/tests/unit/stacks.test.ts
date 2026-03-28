import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { devConfig } from '../../config/dev';
import { prodConfig } from '../../config/prod';
import { IamRoleStack } from '../../lib/iamRole';
import { LambdaStack } from '../../lib/lambda';
import { ApiGatewayStack } from '../../lib/apiGateway';
import { WafStack } from '../../lib/waf';

const config = devConfig;
const env = { account: config.account, region: config.region };

describe('IamRoleStack', () => {
  const app = new cdk.App();
  const stack = new IamRoleStack(app, 'TestIamRole', { config, env });
  const template = Template.fromStack(stack);

  test('creates Lambda Execution IAM Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-lambda-execution',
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

  test('creates API Gateway CloudWatch IAM Role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-dev-iam-role-apigw-cloudwatch',
      AssumeRolePolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Principal: { Service: 'apigateway.amazonaws.com' },
          },
        ],
      },
    });
  });

  test('creates 2 IAM Roles', () => {
    template.resourceCountIs('AWS::IAM::Role', 2);
  });

  test('creates 2 IAM Managed Policies', () => {
    template.resourceCountIs('AWS::IAM::ManagedPolicy', 2);
  });

  test('Lambda policy allows CloudWatch Logs, DynamoDB, and X-Ray', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'template-dev-iam-policy-lambda-execution',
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
          {
            Sid: 'AllowDynamoDB',
            Effect: 'Allow',
            Action: [
              'dynamodb:GetItem',
              'dynamodb:PutItem',
              'dynamodb:UpdateItem',
              'dynamodb:DeleteItem',
              'dynamodb:Query',
              'dynamodb:Scan',
            ],
            Resource: '*',
          },
          {
            Sid: 'AllowXRay',
            Effect: 'Allow',
            Action: [
              'xray:PutTraceSegments',
              'xray:PutTelemetryRecords',
            ],
            Resource: '*',
          },
        ],
      },
    });
  });

  test('API Gateway CloudWatch policy allows logs actions', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'template-dev-iam-policy-apigw-cloudwatch',
      PolicyDocument: {
        Statement: [
          {
            Sid: 'AllowCloudWatchLogs',
            Effect: 'Allow',
            Action: [
              'logs:CreateLogGroup',
              'logs:CreateLogStream',
              'logs:DescribeLogGroups',
              'logs:DescribeLogStreams',
              'logs:PutLogEvents',
              'logs:GetLogEvents',
              'logs:FilterLogEvents',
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

  test('creates Lambda function with zip code', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      FunctionName: 'template-dev-lambda-api-handler',
      Runtime: 'python3.12',
      Handler: 'index.handler',
      MemorySize: 256,
      Timeout: 30,
      Architectures: ['x86_64'],
    });
  });

  test('Lambda has inline zip code placeholder', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      Code: {
        ZipFile: 'def handler(event, context):\n    return {"statusCode": 200, "body": "Hello from Lambda"}',
      },
    });
  });

  test('Lambda has environment variables', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      Environment: {
        Variables: {
          SYSTEM_NAME: 'template',
          ENV_TYPE: 'dev',
          LOG_LEVEL: 'DEBUG',
        },
      },
    });
  });

  test('Lambda has X-Ray tracing enabled', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      TracingConfig: {
        Mode: 'Active',
      },
    });
  });

  test('Lambda has correct IAM role ARN', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      Role: 'arn:aws:iam::PLACEHOLDER:role/template-dev-iam-role-lambda-execution',
    });
  });

  test('creates Lambda Permission for API Gateway', () => {
    template.hasResourceProperties('AWS::Lambda::Permission', {
      Action: 'lambda:InvokeFunction',
      Principal: 'apigateway.amazonaws.com',
      SourceArn: 'arn:aws:execute-api:ap-northeast-1:PLACEHOLDER:*',
    });
  });

  test('creates 1 Lambda Function', () => {
    template.resourceCountIs('AWS::Lambda::Function', 1);
  });

  test('creates 1 Lambda Permission', () => {
    template.resourceCountIs('AWS::Lambda::Permission', 1);
  });
});

describe('ApiGatewayStack', () => {
  const app = new cdk.App();
  const stack = new ApiGatewayStack(app, 'TestApiGateway', { config, env });
  const template = Template.fromStack(stack);

  test('creates REST API', () => {
    template.hasResourceProperties('AWS::ApiGateway::RestApi', {
      Name: 'template-dev-apigw-rest-api',
      Description: 'template-dev-apigw-rest-api',
      EndpointConfiguration: {
        Types: ['REGIONAL'],
      },
    });
  });

  test('creates proxy resource', () => {
    template.hasResourceProperties('AWS::ApiGateway::Resource', {
      PathPart: '{proxy+}',
    });
  });

  test('creates OPTIONS method for CORS', () => {
    template.hasResourceProperties('AWS::ApiGateway::Method', {
      HttpMethod: 'OPTIONS',
      AuthorizationType: 'NONE',
      Integration: {
        Type: 'MOCK',
      },
    });
  });

  test('creates ANY method with Lambda proxy integration', () => {
    template.hasResourceProperties('AWS::ApiGateway::Method', {
      HttpMethod: 'ANY',
      AuthorizationType: 'NONE',
      Integration: {
        Type: 'AWS_PROXY',
        IntegrationHttpMethod: 'POST',
        Uri: 'arn:aws:apigateway:ap-northeast-1:lambda:path/2015-03-31/functions/arn:aws:lambda:ap-northeast-1:PLACEHOLDER:function:template-dev-lambda-api-handler/invocations',
      },
    });
  });

  test('creates Stage with method settings', () => {
    template.hasResourceProperties('AWS::ApiGateway::Stage', {
      StageName: 'dev',
      MethodSettings: [
        {
          HttpMethod: '*',
          ResourcePath: '/*',
          MetricsEnabled: true,
          DataTraceEnabled: true,
          ThrottlingBurstLimit: 50,
          ThrottlingRateLimit: 100,
        },
      ],
    });
  });

  test('creates access log group when enabled', () => {
    template.hasResourceProperties('AWS::Logs::LogGroup', {
      LogGroupName: '/aws/apigateway/template-dev-apigw-rest-api',
      RetentionInDays: 30,
    });
  });

  test('creates 1 REST API', () => {
    template.resourceCountIs('AWS::ApiGateway::RestApi', 1);
  });

  test('creates 1 Deployment', () => {
    template.resourceCountIs('AWS::ApiGateway::Deployment', 1);
  });

  test('creates 1 Stage', () => {
    template.resourceCountIs('AWS::ApiGateway::Stage', 1);
  });

  test('creates 2 Methods (OPTIONS + ANY)', () => {
    template.resourceCountIs('AWS::ApiGateway::Method', 2);
  });
});

describe('ApiGatewayStack with API Key', () => {
  const app = new cdk.App();
  const apiKeyConfig = {
    ...prodConfig,
  };
  const stack = new ApiGatewayStack(app, 'TestApiGatewayApiKey', {
    config: apiKeyConfig,
    env: { account: apiKeyConfig.account, region: apiKeyConfig.region },
  });
  const template = Template.fromStack(stack);

  test('creates Usage Plan', () => {
    template.hasResourceProperties('AWS::ApiGateway::UsagePlan', {
      UsagePlanName: 'template-prod-apigw-usage-plan',
      Throttle: {
        BurstLimit: 200,
        RateLimit: 500,
      },
    });
  });

  test('creates API Key', () => {
    template.hasResourceProperties('AWS::ApiGateway::ApiKey', {
      Name: 'template-prod-apigw-api-key',
      Enabled: true,
    });
  });

  test('ANY method requires API Key', () => {
    template.hasResourceProperties('AWS::ApiGateway::Method', {
      HttpMethod: 'ANY',
      ApiKeyRequired: true,
    });
  });

  test('creates 1 Usage Plan Key', () => {
    template.resourceCountIs('AWS::ApiGateway::UsagePlanKey', 1);
  });
});

describe('WafStack', () => {
  const app = new cdk.App();
  const stack = new WafStack(app, 'TestWaf', { config, env });
  const template = Template.fromStack(stack);

  test('creates WAF WebACL', () => {
    template.hasResourceProperties('AWS::WAFv2::WebACL', {
      Name: 'template-dev-waf-web-acl',
      Scope: 'REGIONAL',
      DefaultAction: { Allow: {} },
    });
  });

  test('WebACL has Common Rule Set', () => {
    template.hasResourceProperties('AWS::WAFv2::WebACL', {
      Rules: [
        {
          Name: 'AWSManagedRulesCommonRuleSet',
          Priority: 1,
          OverrideAction: { None: {} },
          Statement: {
            ManagedRuleGroupStatement: {
              VendorName: 'AWS',
              Name: 'AWSManagedRulesCommonRuleSet',
            },
          },
        },
        {
          Name: 'AWSManagedRulesKnownBadInputsRuleSet',
          Priority: 2,
          OverrideAction: { None: {} },
          Statement: {
            ManagedRuleGroupStatement: {
              VendorName: 'AWS',
              Name: 'AWSManagedRulesKnownBadInputsRuleSet',
            },
          },
        },
        {
          Name: 'RateLimitRule',
          Priority: 3,
          Action: { Block: {} },
          Statement: {
            RateBasedStatement: {
              Limit: 1000,
              AggregateKeyType: 'IP',
            },
          },
        },
      ],
    });
  });

  test('creates WebACL Association', () => {
    template.resourceCountIs('AWS::WAFv2::WebACLAssociation', 1);
  });

  test('creates 1 WebACL', () => {
    template.resourceCountIs('AWS::WAFv2::WebACL', 1);
  });
});
