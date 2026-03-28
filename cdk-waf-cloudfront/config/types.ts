export type EnvType = 'dev' | 'prod';

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  /**
   * WAF WebACL for CloudFront must be deployed in us-east-1.
   * CloudFront distributions can only be associated with WAF WebACLs
   * that have CLOUDFRONT scope, which requires the us-east-1 region.
   */
  readonly region: string;

  // WAF
  readonly wafDefaultAction: 'ALLOW' | 'BLOCK';
  readonly rateLimitPerIp: number;
  readonly enableSqliRuleSet: boolean;
  readonly enableIpReputationList: boolean;
  readonly enableAnonymousIpList: boolean;

  // Geo Restriction
  readonly enableGeoBlock: boolean;
  readonly blockedCountryCodes: string[];

  // IP Set
  readonly enableIpSet: boolean;
  readonly ipSetAction: 'ALLOW' | 'BLOCK';
  readonly ipAddresses: string[];

  // Logging
  readonly logRetentionDays: number | undefined;
  readonly enableS3Archiving: boolean;
}
