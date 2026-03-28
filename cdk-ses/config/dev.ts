import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Route53
  parentNakedDomain: 'ogura-linux.dev',

  // SES
  sendMailDomain: 'ogura-linux.dev',
  sendMailSubDomain: 'mail',
  isSendingEnabled: true,
  tlsPolicy: 'OPTIONAL',
  isReputationMetricsEnabled: true,
  engagementMetrics: 'ENABLED',
  optimizedSharedDelivery: 'ENABLED',
  isEventDestinationEnabled: true,
  behaviorOnMxFailure: 'USE_DEFAULT_VALUE',
  dkimSigningKeyLength: 'RSA_2048_BIT',
  isDkimAttributesSigningEnabled: true,
  isFeedbackAttributesEmailForwardingEnabled: true,
};
