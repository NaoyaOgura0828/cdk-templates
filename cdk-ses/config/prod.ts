import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Route53
  parentNakedDomain: 'ogura-linux.dev',

  // SES
  sendMailDomain: 'ogura-linux.dev',
  sendMailSubDomain: 'mail',
  isSendingEnabled: true,
  tlsPolicy: 'REQUIRE',
  isReputationMetricsEnabled: true,
  engagementMetrics: 'ENABLED',
  optimizedSharedDelivery: 'ENABLED',
  isEventDestinationEnabled: true,
  behaviorOnMxFailure: 'USE_DEFAULT_VALUE',
  dkimSigningKeyLength: 'RSA_2048_BIT',
  isDkimAttributesSigningEnabled: true,
  isFeedbackAttributesEmailForwardingEnabled: true,
};
