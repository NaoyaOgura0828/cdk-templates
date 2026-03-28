import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  /**
   * WAF for CloudFront must be in us-east-1.
   * CloudFront only accepts WebACLs with CLOUDFRONT scope created in us-east-1.
   */
  region: 'us-east-1',

  // WAF
  wafDefaultAction: 'ALLOW',
  rateLimitPerIp: 2000,
  enableSqliRuleSet: true,
  enableIpReputationList: true,
  enableAnonymousIpList: true,

  // Geo Restriction
  enableGeoBlock: false,
  blockedCountryCodes: [],

  // IP Set
  enableIpSet: false,
  ipSetAction: 'BLOCK',
  ipAddresses: [],

  // Logging
  logRetentionDays: 30,
  enableS3Archiving: false,
};
