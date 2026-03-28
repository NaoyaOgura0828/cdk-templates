export type EnvType = 'dev' | 'prod';

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // Route53
  readonly parentNakedDomain: string;

  // SES
  readonly sendMailDomain: string;
  readonly sendMailSubDomain: string;
  readonly isSendingEnabled: boolean;
  readonly dedicatedIpPoolName?: string;
  readonly customRedirectDomain?: string;
  readonly tlsPolicy: 'REQUIRE' | 'OPTIONAL';
  readonly isReputationMetricsEnabled: boolean;
  readonly engagementMetrics: 'ENABLED' | 'DISABLED';
  readonly optimizedSharedDelivery: 'ENABLED' | 'DISABLED';
  readonly isEventDestinationEnabled: boolean;
  readonly behaviorOnMxFailure: 'USE_DEFAULT_VALUE' | 'REJECT_MESSAGE';
  readonly dkimSigningKeyLength: 'RSA_1024_BIT' | 'RSA_2048_BIT';
  readonly isDkimAttributesSigningEnabled: boolean;
  readonly isFeedbackAttributesEmailForwardingEnabled: boolean;
}
