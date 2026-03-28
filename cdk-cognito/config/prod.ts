import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Cognito User Pool
  userPool: {
    passwordPolicy: {
      minLength: 12,
      requireUppercase: true,
      requireLowercase: true,
      requireNumbers: true,
      requireSymbols: true,
    },
    mfaConfiguration: 'OPTIONAL',
    advancedSecurityMode: 'ENFORCED',
    deletionProtection: true,
  },

  // Cognito User Pool Client
  userPoolClient: {
    accessTokenValidityHours: 1,
    idTokenValidityHours: 1,
    refreshTokenValidityDays: 7,
    oauthCallbackUrls: ['https://example.com/callback'],
    oauthLogoutUrls: ['https://example.com/logout'],
    enableOAuth: true,
  },

  // Cognito Domain
  domain: {
    domainPrefix: 'cognito-prod-app',
  },

  // Lambda Triggers
  triggers: {
    enablePreSignUp: true,
    enablePostConfirmation: true,
    enableCustomMessage: true,
  },

  // Lambda
  lambda: {
    runtime: 'nodejs22.x',
    memorySize: 256,
    timeout: 10,
  },
};
