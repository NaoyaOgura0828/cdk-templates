import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // S3
  bucketSuffix: 'static-site',
  enableVersioning: true,
  enableAccessLogging: false,

  // CloudFront
  defaultRootObject: 'index.html',
  priceClass: 'PriceClass_200',
  enableCompression: true,

  // Route53
  // hostedZoneName: 'example.com',
  // domainName: 'app.example.com',

  // SPA
  errorResponsePagePath: '/index.html',
  errorResponseHttpStatus: 200,
};
