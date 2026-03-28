import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { devConfig } from '../../config/dev';
import { prodConfig } from '../../config/prod';
import { EnvironmentConfig } from '../../config/types';
import { IamRoleStack } from '../../lib/iamRole';
import { LambdaTriggersStack } from '../../lib/lambdaTriggers';
import { CognitoStack } from '../../lib/cognito';

function synthesize<T extends cdk.Stack>(
  StackClass: new (scope: cdk.App, id: string, props: { config: EnvironmentConfig; env: cdk.Environment }) => T,
  config: EnvironmentConfig,
): Template {
  const app = new cdk.App();
  const stack = new StackClass(app, 'TestStack', {
    config,
    env: { account: config.account, region: config.region },
  });
  return Template.fromStack(stack);
}

// ---------------------------------------------------------------------------
// IamRoleStack
// ---------------------------------------------------------------------------
describe('IamRoleStack', () => {
  const template = synthesize(IamRoleStack, devConfig);

  test('creates Lambda execution role for Cognito triggers', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'cognito-dev-iam-role-lambda-cognito-trigger',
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

  test('attaches managed policy with SES and CloudWatch Logs permissions', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'cognito-dev-iam-policy-lambda-cognito-trigger',
      PolicyDocument: {
        Statement: [
          {
            Sid: 'AllowCloudWatchLogs',
            Action: [
              'logs:CreateLogGroup',
              'logs:CreateLogStream',
              'logs:PutLogEvents',
            ],
            Effect: 'Allow',
            Resource: '*',
          },
          {
            Sid: 'AllowSesSendEmail',
            Action: [
              'ses:SendEmail',
              'ses:SendRawEmail',
            ],
            Effect: 'Allow',
            Resource: '*',
          },
        ],
      },
    });
  });
});

// ---------------------------------------------------------------------------
// LambdaTriggersStack
// ---------------------------------------------------------------------------
describe('LambdaTriggersStack', () => {
  const template = synthesize(LambdaTriggersStack, devConfig);

  test('creates Pre Sign-up Lambda when enabled', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      FunctionName: 'cognito-dev-lambda-pre-sign-up',
      Runtime: 'nodejs22.x',
      Handler: 'index.handler',
      MemorySize: 128,
      Timeout: 10,
    });
  });

  test('creates Post Confirmation Lambda when enabled', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      FunctionName: 'cognito-dev-lambda-post-confirmation',
      Runtime: 'nodejs22.x',
      Handler: 'index.handler',
    });
  });

  test('creates Custom Message Lambda when enabled', () => {
    template.hasResourceProperties('AWS::Lambda::Function', {
      FunctionName: 'cognito-dev-lambda-custom-message',
      Runtime: 'nodejs22.x',
      Handler: 'index.handler',
    });
  });

  test('does not create Lambda functions when triggers are disabled', () => {
    const disabledConfig: EnvironmentConfig = {
      ...devConfig,
      triggers: {
        enablePreSignUp: false,
        enablePostConfirmation: false,
        enableCustomMessage: false,
      },
    };
    const t = synthesize(LambdaTriggersStack, disabledConfig);
    t.resourceCountIs('AWS::Lambda::Function', 0);
  });
});

// ---------------------------------------------------------------------------
// CognitoStack
// ---------------------------------------------------------------------------
describe('CognitoStack', () => {
  const template = synthesize(CognitoStack, devConfig);

  test('creates User Pool with correct password policy', () => {
    template.hasResourceProperties('AWS::Cognito::UserPool', {
      UserPoolName: 'cognito-dev-user-pool',
      AutoVerifiedAttributes: ['email'],
      Policies: {
        PasswordPolicy: {
          MinimumLength: 8,
          RequireUppercase: true,
          RequireLowercase: true,
          RequireNumbers: true,
          RequireSymbols: true,
        },
      },
    });
  });

  test('User Pool has email-only account recovery', () => {
    template.hasResourceProperties('AWS::Cognito::UserPool', {
      AccountRecoverySetting: {
        RecoveryMechanisms: [
          { Name: 'verified_email', Priority: 1 },
        ],
      },
    });
  });

  test('User Pool has MFA OFF for dev', () => {
    template.hasResourceProperties('AWS::Cognito::UserPool', {
      MfaConfiguration: 'OFF',
    });
  });

  test('User Pool has email schema attribute', () => {
    template.hasResourceProperties('AWS::Cognito::UserPool', {
      Schema: [
        {
          Name: 'email',
          AttributeDataType: 'String',
          Required: true,
          Mutable: true,
        },
      ],
    });
  });

  test('User Pool has deletion protection INACTIVE for dev', () => {
    template.hasResourceProperties('AWS::Cognito::UserPool', {
      DeletionProtection: 'INACTIVE',
    });
  });

  test('User Pool has Lambda triggers configured', () => {
    template.hasResourceProperties('AWS::Cognito::UserPool', {
      LambdaConfig: {
        PreSignUp: `arn:aws:lambda:ap-northeast-1:PLACEHOLDER:function:cognito-dev-lambda-pre-sign-up`,
        PostConfirmation: `arn:aws:lambda:ap-northeast-1:PLACEHOLDER:function:cognito-dev-lambda-post-confirmation`,
        CustomMessage: `arn:aws:lambda:ap-northeast-1:PLACEHOLDER:function:cognito-dev-lambda-custom-message`,
      },
    });
  });

  test('creates Lambda invoke permissions for triggers', () => {
    template.resourceCountIs('AWS::Lambda::Permission', 3);
  });

  test('creates User Pool Client with correct auth flows', () => {
    template.hasResourceProperties('AWS::Cognito::UserPoolClient', {
      ClientName: 'cognito-dev-user-pool-client',
      ExplicitAuthFlows: [
        'ALLOW_USER_SRP_AUTH',
        'ALLOW_REFRESH_TOKEN_AUTH',
      ],
      PreventUserExistenceErrors: 'ENABLED',
    });
  });

  test('User Pool Client has correct token validity', () => {
    template.hasResourceProperties('AWS::Cognito::UserPoolClient', {
      AccessTokenValidity: 1,
      IdTokenValidity: 1,
      RefreshTokenValidity: 30,
      TokenValidityUnits: {
        AccessToken: 'hours',
        IdToken: 'hours',
        RefreshToken: 'days',
      },
    });
  });

  test('User Pool Client has OAuth configured', () => {
    template.hasResourceProperties('AWS::Cognito::UserPoolClient', {
      AllowedOAuthFlows: ['code'],
      AllowedOAuthFlowsUserPoolClient: true,
      AllowedOAuthScopes: ['openid', 'email', 'profile'],
      CallbackURLs: ['http://localhost:3000/callback'],
      LogoutURLs: ['http://localhost:3000/logout'],
      SupportedIdentityProviders: ['COGNITO'],
    });
  });

  test('creates User Pool Domain', () => {
    template.hasResourceProperties('AWS::Cognito::UserPoolDomain', {
      Domain: 'cognito-dev-app',
    });
  });

  test('creates Resource Server when OAuth is enabled', () => {
    template.hasResourceProperties('AWS::Cognito::UserPoolResourceServer', {
      Identifier: 'cognito-dev-resource-server',
      Name: 'cognito-dev-resource-server',
    });
  });

  test('does not create Resource Server when OAuth is disabled', () => {
    const noOAuthConfig: EnvironmentConfig = {
      ...devConfig,
      userPoolClient: {
        ...devConfig.userPoolClient,
        enableOAuth: false,
      },
    };
    const t = synthesize(CognitoStack, noOAuthConfig);
    t.resourceCountIs('AWS::Cognito::UserPoolResourceServer', 0);
  });
});

// ---------------------------------------------------------------------------
// Prod config assertions
// ---------------------------------------------------------------------------
describe('CognitoStack (prod)', () => {
  const template = synthesize(CognitoStack, prodConfig);

  test('User Pool has deletion protection ACTIVE for prod', () => {
    template.hasResourceProperties('AWS::Cognito::UserPool', {
      DeletionProtection: 'ACTIVE',
    });
  });

  test('User Pool has MFA OPTIONAL for prod', () => {
    template.hasResourceProperties('AWS::Cognito::UserPool', {
      MfaConfiguration: 'OPTIONAL',
      EnabledMfas: ['SOFTWARE_TOKEN_MFA'],
    });
  });

  test('User Pool has advanced security ENFORCED for prod', () => {
    template.hasResourceProperties('AWS::Cognito::UserPool', {
      UserPoolAddOns: {
        AdvancedSecurityMode: 'ENFORCED',
      },
    });
  });

  test('Password policy has min length 12 for prod', () => {
    template.hasResourceProperties('AWS::Cognito::UserPool', {
      Policies: {
        PasswordPolicy: {
          MinimumLength: 12,
        },
      },
    });
  });
});
