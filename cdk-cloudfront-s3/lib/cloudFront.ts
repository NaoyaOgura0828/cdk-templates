import * as cdk from 'aws-cdk-lib';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface CloudFrontStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class CloudFrontStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: CloudFrontStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Lookup the content bucket by name (no cross-stack reference)
    const contentBucketName = n.contentBucketName(config.account, config.bucketSuffix);
    const contentBucket = s3.Bucket.fromBucketName(
      this,
      'ContentBucket',
      contentBucketName,
    );

    // Origin Access Control
    const oac = new cloudfront.CfnOriginAccessControl(this, 'OAC', {
      originAccessControlConfig: {
        name: n.oacName,
        originAccessControlOriginType: 's3',
        signingBehavior: 'always',
        signingProtocol: 'sigv4',
        description: `OAC for ${n.prefix} CloudFront distribution`,
      },
    });

    // Logging configuration (optional)
    const loggingConfig = config.enableAccessLogging
      ? {
          bucket: n.accessLogBucketName(config.account, config.bucketSuffix) + '.s3.amazonaws.com',
          prefix: 'cloudfront/',
        }
      : undefined;

    // ViewerCertificate configuration
    const viewerCertificate = config.acmCertificateArn && config.customDomain
      ? {
          acmCertificateArn: config.acmCertificateArn,
          minimumProtocolVersion: 'TLSv1.2_2021',
          sslSupportMethod: 'sni-only',
        }
      : {
          cloudFrontDefaultCertificate: true,
        };

    // CloudFront Distribution (CfnDistribution for full control)
    const distribution = new cloudfront.CfnDistribution(this, 'Distribution', {
      distributionConfig: {
        enabled: true,
        comment: n.distributionComment,
        defaultRootObject: config.defaultRootObject,
        priceClass: config.priceClass,
        httpVersion: 'http2and3',
        ipv6Enabled: true,
        ...(config.customDomain ? { aliases: [config.customDomain] } : {}),
        ...(config.webAclArn ? { webAclId: config.webAclArn } : {}),
        viewerCertificate,
        origins: [
          {
            id: 'S3Origin',
            domainName: contentBucket.bucketRegionalDomainName,
            originAccessControlId: oac.attrId,
            s3OriginConfig: {
              originAccessIdentity: '',
            },
          },
        ],
        defaultCacheBehavior: {
          targetOriginId: 'S3Origin',
          viewerProtocolPolicy: 'redirect-to-https',
          allowedMethods: ['GET', 'HEAD', 'OPTIONS'],
          cachedMethods: ['GET', 'HEAD'],
          cachePolicyId: '658327ea-f89d-4fab-a63d-7e88639e58f6', // CachingOptimized
          compress: config.enableCompression,
        },
        customErrorResponses: [
          {
            errorCode: 403,
            responseCode: config.errorResponseHttpStatus,
            responsePagePath: config.errorResponsePagePath,
            errorCachingMinTtl: 10,
          },
          {
            errorCode: 404,
            responseCode: config.errorResponseHttpStatus,
            responsePagePath: config.errorResponsePagePath,
            errorCachingMinTtl: 10,
          },
        ],
        ...(loggingConfig ? { logging: loggingConfig } : {}),
      },
      tags: [
        { key: 'Name', value: n.distributionComment },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // S3 Bucket Policy: Allow CloudFront OAC to GetObject
    new s3.CfnBucketPolicy(this, 'ContentBucketPolicy', {
      bucket: contentBucketName,
      policyDocument: new iam.PolicyDocument({
        statements: [
          new iam.PolicyStatement({
            effect: iam.Effect.ALLOW,
            principals: [new iam.ServicePrincipal('cloudfront.amazonaws.com')],
            actions: ['s3:GetObject'],
            resources: [`${contentBucket.bucketArn}/*`],
            conditions: {
              StringEquals: {
                'AWS:SourceArn': `arn:aws:cloudfront::${config.account}:distribution/${distribution.attrId}`,
              },
            },
          }),
        ],
      }).toJSON(),
    });

    cdk.Tags.of(this).add('SystemName', n.sys);
    cdk.Tags.of(this).add('EnvType', config.envType);
  }
}
