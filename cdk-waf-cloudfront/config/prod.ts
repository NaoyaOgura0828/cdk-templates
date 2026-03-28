import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: 'PLACEHOLDER',
  /**
   * WAF for CloudFront must be in us-east-1.
   * CloudFront only accepts WebACLs with CLOUDFRONT scope created in us-east-1.
   */
  region: 'us-east-1',

  // WAF
  wafDefaultAction: 'ALLOW',
  rateLimitPerIp: 1000,
  enableSqliRuleSet: true,
  enableIpReputationList: true,
  enableAnonymousIpList: true,

  // Geo Restriction
  enableGeoBlock: true,
  blockedCountryCodes: ['KP', 'IR', 'CU'],

  // IP Set
  enableIpSet: true,
  ipSetAction: 'BLOCK',
  ipAddresses: ['198.51.100.0/24', '203.0.113.0/24'],

  // Logging
  logRetentionDays: 365,
  enableS3Archiving: true,
};
