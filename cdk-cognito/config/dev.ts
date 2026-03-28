import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Cognito User Pool
  userPool: {
    passwordPolicy: {
      minLength: 8,
      requireUppercase: true,
      requireLowercase: true,
      requireNumbers: true,
      requireSymbols: true,
    },
    mfaConfiguration: 'OFF',
    advancedSecurityMode: 'OFF',
    deletionProtection: false,
  },

  // Cognito User Pool Client
  userPoolClient: {
    accessTokenValidityHours: 1,
    idTokenValidityHours: 1,
    refreshTokenValidityDays: 30,
    oauthCallbackUrls: ['http://localhost:3000/callback'],
    oauthLogoutUrls: ['http://localhost:3000/logout'],
    enableOAuth: true,
  },

  // Cognito Domain
  domain: {
    domainPrefix: 'cognito-dev-app',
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
    memorySize: 128,
    timeout: 10,
  },
};
