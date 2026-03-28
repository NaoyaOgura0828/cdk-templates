export type EnvType = 'dev' | 'prod';

export interface PasswordPolicy {
  readonly minLength: number;
  readonly requireUppercase: boolean;
  readonly requireLowercase: boolean;
  readonly requireNumbers: boolean;
  readonly requireSymbols: boolean;
}

export interface UserPoolConfig {
  readonly passwordPolicy: PasswordPolicy;
  readonly mfaConfiguration: 'OFF' | 'ON' | 'OPTIONAL';
  readonly advancedSecurityMode: 'OFF' | 'AUDIT' | 'ENFORCED';
  readonly deletionProtection: boolean;
}

export interface UserPoolClientConfig {
  readonly accessTokenValidityHours: number;
  readonly idTokenValidityHours: number;
  readonly refreshTokenValidityDays: number;
  readonly oauthCallbackUrls: string[];
  readonly oauthLogoutUrls: string[];
  readonly enableOAuth: boolean;
}

export interface DomainConfig {
  readonly domainPrefix: string;
}

export interface TriggersConfig {
  readonly enablePreSignUp: boolean;
  readonly enablePostConfirmation: boolean;
  readonly enableCustomMessage: boolean;
}

export interface LambdaConfig {
  readonly runtime: string;
  readonly memorySize: number;
  readonly timeout: number;
}

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // Cognito User Pool
  readonly userPool: UserPoolConfig;

  // Cognito User Pool Client
  readonly userPoolClient: UserPoolClientConfig;

  // Cognito Domain
  readonly domain: DomainConfig;

  // Lambda Triggers
  readonly triggers: TriggersConfig;

  // Lambda
  readonly lambda: LambdaConfig;
}
