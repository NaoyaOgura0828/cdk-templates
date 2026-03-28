import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // S3
  bucketSuffix: 'static-site',
  enableVersioning: true,
  enableAccessLogging: true,

  // CloudFront
  defaultRootObject: 'index.html',
  priceClass: 'PriceClass_All',
  enableCompression: true,

  // Route53
  // hostedZoneName: 'example.com',
  // domainName: 'app.example.com',

  // SPA
  errorResponsePagePath: '/index.html',
  errorResponseHttpStatus: 200,
};
