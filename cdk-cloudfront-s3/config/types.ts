export type EnvType = 'dev' | 'prod';

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // S3
  readonly bucketSuffix: string;
  readonly enableVersioning: boolean;
  readonly enableAccessLogging: boolean;

  // CloudFront
  readonly defaultRootObject: string;
  readonly priceClass: 'PriceClass_All' | 'PriceClass_200' | 'PriceClass_100';
  readonly customDomain?: string;
  readonly acmCertificateArn?: string;
  readonly webAclArn?: string;
  readonly enableCompression: boolean;

  // Route53
  readonly hostedZoneName?: string;
  readonly domainName?: string;

  // SPA
  readonly errorResponsePagePath: string;
  readonly errorResponseHttpStatus: number;
}
