import * as cdk from 'aws-cdk-lib';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface CognitoStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class CognitoStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: CognitoStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Build Lambda trigger config
    const lambdaConfig: cognito.CfnUserPool.LambdaConfigProperty = {
      ...(config.triggers.enablePreSignUp && {
        preSignUp: n.preSignUpFunctionArn(config.account, config.region),
      }),
      ...(config.triggers.enablePostConfirmation && {
        postConfirmation: n.postConfirmationFunctionArn(config.account, config.region),
      }),
      ...(config.triggers.enableCustomMessage && {
        customMessage: n.customMessageFunctionArn(config.account, config.region),
      }),
    };

    // User Pool
    const userPool = new cognito.CfnUserPool(this, 'UserPool', {
      userPoolName: n.userPoolName,
      autoVerifiedAttributes: ['email'],
      usernameAttributes: ['email'],
      accountRecoverySetting: {
        recoveryMechanisms: [
          { name: 'verified_email', priority: 1 },
        ],
      },
      policies: {
        passwordPolicy: {
          minimumLength: config.userPool.passwordPolicy.minLength,
          requireUppercase: config.userPool.passwordPolicy.requireUppercase,
          requireLowercase: config.userPool.passwordPolicy.requireLowercase,
          requireNumbers: config.userPool.passwordPolicy.requireNumbers,
          requireSymbols: config.userPool.passwordPolicy.requireSymbols,
        },
      },
      mfaConfiguration: config.userPool.mfaConfiguration,
      enabledMfas: config.userPool.mfaConfiguration !== 'OFF'
        ? ['SOFTWARE_TOKEN_MFA']
        : undefined,
      schema: [
        {
          name: 'email',
          attributeDataType: 'String',
          required: true,
          mutable: true,
        },
      ],
      lambdaConfig: Object.keys(lambdaConfig).length > 0 ? lambdaConfig : undefined,
      deletionProtection: config.userPool.deletionProtection ? 'ACTIVE' : 'INACTIVE',
      userPoolAddOns: config.userPool.advancedSecurityMode !== 'OFF'
        ? { advancedSecurityMode: config.userPool.advancedSecurityMode }
        : undefined,
      userPoolTags: {
        Name: n.userPoolName,
        SystemName: n.sys,
        EnvType: config.envType,
      },
    });

    // Lambda invoke permissions for Cognito triggers
    if (config.triggers.enablePreSignUp) {
      new cdk.CfnResource(this, 'PreSignUpPermission', {
        type: 'AWS::Lambda::Permission',
        properties: {
          Action: 'lambda:InvokeFunction',
          FunctionName: n.preSignUpFunctionArn(config.account, config.region),
          Principal: 'cognito-idp.amazonaws.com',
          SourceArn: userPool.attrArn,
        },
      });
    }

    if (config.triggers.enablePostConfirmation) {
      new cdk.CfnResource(this, 'PostConfirmationPermission', {
        type: 'AWS::Lambda::Permission',
        properties: {
          Action: 'lambda:InvokeFunction',
          FunctionName: n.postConfirmationFunctionArn(config.account, config.region),
          Principal: 'cognito-idp.amazonaws.com',
          SourceArn: userPool.attrArn,
        },
      });
    }

    if (config.triggers.enableCustomMessage) {
      new cdk.CfnResource(this, 'CustomMessagePermission', {
        type: 'AWS::Lambda::Permission',
        properties: {
          Action: 'lambda:InvokeFunction',
          FunctionName: n.customMessageFunctionArn(config.account, config.region),
          Principal: 'cognito-idp.amazonaws.com',
          SourceArn: userPool.attrArn,
        },
      });
    }

    // User Pool Client
    new cognito.CfnUserPoolClient(this, 'UserPoolClient', {
      clientName: n.userPoolClientName,
      userPoolId: userPool.ref,
      explicitAuthFlows: [
        'ALLOW_USER_SRP_AUTH',
        'ALLOW_REFRESH_TOKEN_AUTH',
      ],
      accessTokenValidity: config.userPoolClient.accessTokenValidityHours,
      idTokenValidity: config.userPoolClient.idTokenValidityHours,
      refreshTokenValidity: config.userPoolClient.refreshTokenValidityDays,
      tokenValidityUnits: {
        accessToken: 'hours',
        idToken: 'hours',
        refreshToken: 'days',
      },
      preventUserExistenceErrors: 'ENABLED',
      ...(config.userPoolClient.enableOAuth && {
        allowedOAuthFlows: ['code'],
        allowedOAuthFlowsUserPoolClient: true,
        allowedOAuthScopes: ['openid', 'email', 'profile'],
        callbackUrLs: config.userPoolClient.oauthCallbackUrls,
        logoutUrLs: config.userPoolClient.oauthLogoutUrls,
        supportedIdentityProviders: ['COGNITO'],
      }),
    });

    // User Pool Domain
    new cognito.CfnUserPoolDomain(this, 'UserPoolDomain', {
      domain: config.domain.domainPrefix,
      userPoolId: userPool.ref,
    });

    // Resource Server (optional, created when OAuth is enabled)
    if (config.userPoolClient.enableOAuth) {
      new cognito.CfnUserPoolResourceServer(this, 'ResourceServer', {
        identifier: n.resourceServerIdentifier,
        name: n.resourceServerIdentifier,
        userPoolId: userPool.ref,
      });
    }

    cdk.Tags.of(this).add('Name', id);
    cdk.Tags.of(this).add('SystemName', n.sys);
    cdk.Tags.of(this).add('EnvType', config.envType);
  }
}
