import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { S3Stack } from '../../lib/s3';
import { AcmStack } from '../../lib/acm';
import { CloudFrontStack } from '../../lib/cloudFront';
import { Route53Stack } from '../../lib/route53';
import { devConfig } from '../../config/dev';
import { EnvironmentConfig } from '../../config/types';

const env = { account: devConfig.account, region: devConfig.region };

// ---------------------------------------------------------------------------
// S3Stack
// ---------------------------------------------------------------------------
describe('S3Stack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new S3Stack(app, 'TestS3Stack', { config: devConfig, env });
    template = Template.fromStack(stack);
  });

  test('creates content bucket with versioning enabled', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 'template-dev-s3-content-static-site-PLACEHOLDER',
      VersioningConfiguration: { Status: 'Enabled' },
    });
  });

  test('content bucket has S3-managed encryption (AES256)', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketEncryption: {
        ServerSideEncryptionConfiguration: [
          {
            ServerSideEncryptionByDefault: {
              SSEAlgorithm: 'AES256',
            },
          },
        ],
      },
    });
  });

  test('content bucket blocks all public access', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    });
  });

  test('content bucket has CORS configuration', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      CorsConfiguration: {
        CorsRules: Match.arrayWith([
          Match.objectLike({
            AllowedMethods: ['GET', 'HEAD'],
            AllowedOrigins: ['*'],
          }),
        ]),
      },
    });
  });

  test('content bucket has required tags', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 'template-dev-s3-content-static-site-PLACEHOLDER',
      Tags: Match.arrayWith([
        { Key: 'EnvType', Value: 'dev' },
        { Key: 'Name', Value: 'template-dev-s3-content-static-site-PLACEHOLDER' },
        { Key: 'SystemName', Value: 'template' },
      ]),
    });
  });

  test('does not create access log bucket when enableAccessLogging is false', () => {
    template.resourceCountIs('AWS::S3::Bucket', 1);
  });

  test('creates access log bucket when enableAccessLogging is true', () => {
    const app = new cdk.App();
    const configWithLogs = { ...devConfig, enableAccessLogging: true };
    const stack = new S3Stack(app, 'TestS3StackWithLogs', {
      config: configWithLogs,
      env,
    });
    const tmpl = Template.fromStack(stack);
    tmpl.resourceCountIs('AWS::S3::Bucket', 2);
    tmpl.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 'template-dev-s3-accesslog-static-site-PLACEHOLDER',
      OwnershipControls: {
        Rules: [{ ObjectOwnership: 'BucketOwnerPreferred' }],
      },
    });
  });
});

// ---------------------------------------------------------------------------
// AcmStack
// ---------------------------------------------------------------------------
describe('AcmStack', () => {
  test('creates certificate when customDomain is set', () => {
    const app = new cdk.App();
    const configWithDomain: EnvironmentConfig = {
      ...devConfig,
      customDomain: 'app.example.com',
    };
    const stack = new AcmStack(app, 'TestAcmStack', {
      config: configWithDomain,
      env,
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::CertificateManager::Certificate', {
      DomainName: 'app.example.com',
      ValidationMethod: 'DNS',
    });
    template.resourceCountIs('AWS::CertificateManager::Certificate', 1);
  });

  test('creates no resources when customDomain is not set', () => {
    const app = new cdk.App();
    const stack = new AcmStack(app, 'TestAcmStackNoDomain', {
      config: devConfig,
      env,
    });
    const template = Template.fromStack(stack);
    template.resourceCountIs('AWS::CertificateManager::Certificate', 0);
  });

  test('certificate has Name and SystemName tags', () => {
    const app = new cdk.App();
    const configWithDomain: EnvironmentConfig = {
      ...devConfig,
      customDomain: 'app.example.com',
    };
    const stack = new AcmStack(app, 'TestAcmStackTags', {
      config: configWithDomain,
      env,
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::CertificateManager::Certificate', {
      Tags: Match.arrayWith([
        { Key: 'Name', Value: 'template-dev-acm-certificate' },
      ]),
    });
    template.hasResourceProperties('AWS::CertificateManager::Certificate', {
      Tags: Match.arrayWith([
        { Key: 'EnvType', Value: 'dev' },
      ]),
    });
  });
});

// ---------------------------------------------------------------------------
// CloudFrontStack
// ---------------------------------------------------------------------------
describe('CloudFrontStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new CloudFrontStack(app, 'TestCloudFrontStack', {
      config: devConfig,
      env,
    });
    template = Template.fromStack(stack);
  });

  test('creates Origin Access Control', () => {
    template.hasResourceProperties(
      'AWS::CloudFront::OriginAccessControl',
      {
        OriginAccessControlConfig: {
          Name: 'template-dev-cloudfront-oac',
          OriginAccessControlOriginType: 's3',
          SigningBehavior: 'always',
          SigningProtocol: 'sigv4',
        },
      },
    );
  });

  test('creates Distribution with S3 origin and OAC', () => {
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        Enabled: true,
        DefaultRootObject: 'index.html',
        Origins: Match.arrayWith([
          Match.objectLike({
            Id: 'S3Origin',
            S3OriginConfig: {
              OriginAccessIdentity: '',
            },
          }),
        ]),
      }),
    });
  });

  test('Distribution has redirect-to-https viewer protocol policy', () => {
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        DefaultCacheBehavior: Match.objectLike({
          ViewerProtocolPolicy: 'redirect-to-https',
        }),
      }),
    });
  });

  test('Distribution uses CachingOptimized cache policy', () => {
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        DefaultCacheBehavior: Match.objectLike({
          CachePolicyId: '658327ea-f89d-4fab-a63d-7e88639e58f6',
        }),
      }),
    });
  });

  test('Distribution has compression enabled', () => {
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        DefaultCacheBehavior: Match.objectLike({
          Compress: true,
        }),
      }),
    });
  });

  test('Distribution has custom error responses for SPA', () => {
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        CustomErrorResponses: Match.arrayWith([
          Match.objectLike({
            ErrorCode: 403,
            ResponseCode: 200,
            ResponsePagePath: '/index.html',
          }),
          Match.objectLike({
            ErrorCode: 404,
            ResponseCode: 200,
            ResponsePagePath: '/index.html',
          }),
        ]),
      }),
    });
  });

  test('Distribution has correct price class', () => {
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        PriceClass: 'PriceClass_200',
      }),
    });
  });

  test('Distribution uses default CloudFront certificate when no custom domain', () => {
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        ViewerCertificate: {
          CloudFrontDefaultCertificate: true,
        },
      }),
    });
  });

  test('creates S3 bucket policy allowing CloudFront OAC access', () => {
    template.hasResourceProperties('AWS::S3::BucketPolicy', {
      Bucket: 'template-dev-s3-content-static-site-PLACEHOLDER',
    });
  });

  test('Distribution has Name tag', () => {
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      Tags: Match.arrayWith([
        { Key: 'Name', Value: 'template-dev-cloudfront-distribution' },
      ]),
    });
  });

  test('Distribution has SystemName and EnvType tags', () => {
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      Tags: Match.arrayWith([
        { Key: 'SystemName', Value: 'template' },
      ]),
    });
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      Tags: Match.arrayWith([
        { Key: 'EnvType', Value: 'dev' },
      ]),
    });
  });

  test('resource counts are correct', () => {
    template.resourceCountIs('AWS::CloudFront::Distribution', 1);
    template.resourceCountIs('AWS::CloudFront::OriginAccessControl', 1);
    template.resourceCountIs('AWS::S3::BucketPolicy', 1);
  });
});

describe('CloudFrontStack with custom domain and WAF', () => {
  test('Distribution includes custom domain, ACM cert, and WAF', () => {
    const app = new cdk.App();
    const configWithDomain: EnvironmentConfig = {
      ...devConfig,
      customDomain: 'app.example.com',
      acmCertificateArn: 'arn:aws:acm:us-east-1:PLACEHOLDER:certificate/abc-123',
      webAclArn: 'arn:aws:wafv2:us-east-1:PLACEHOLDER:global/webacl/my-acl/abc-123',
    };
    const stack = new CloudFrontStack(app, 'TestCloudFrontStackCustom', {
      config: configWithDomain,
      env,
    });
    const tmpl = Template.fromStack(stack);

    tmpl.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        Aliases: ['app.example.com'],
        WebACLId: 'arn:aws:wafv2:us-east-1:PLACEHOLDER:global/webacl/my-acl/abc-123',
        ViewerCertificate: {
          AcmCertificateArn: 'arn:aws:acm:us-east-1:PLACEHOLDER:certificate/abc-123',
          MinimumProtocolVersion: 'TLSv1.2_2021',
          SslSupportMethod: 'sni-only',
        },
      }),
    });
  });
});

// ---------------------------------------------------------------------------
// Route53Stack
// ---------------------------------------------------------------------------
describe('Route53Stack', () => {
  test('creates no resources when hostedZoneName is not set', () => {
    const app = new cdk.App();
    const stack = new Route53Stack(app, 'TestRoute53StackNoZone', {
      config: devConfig,
      env,
    });
    const template = Template.fromStack(stack);
    template.resourceCountIs('AWS::Route53::HostedZone', 0);
    template.resourceCountIs('AWS::Route53::RecordSet', 0);
  });

  test('creates HostedZone when hostedZoneName is set', () => {
    const app = new cdk.App();
    const configWithZone: EnvironmentConfig = {
      ...devConfig,
      hostedZoneName: 'example.com',
    };
    const stack = new Route53Stack(app, 'TestRoute53StackWithZone', {
      config: configWithZone,
      env,
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::Route53::HostedZone', {
      Name: 'example.com',
    });
    template.resourceCountIs('AWS::Route53::HostedZone', 1);
  });

  test('HostedZone has Name tag', () => {
    const app = new cdk.App();
    const configWithZone: EnvironmentConfig = {
      ...devConfig,
      hostedZoneName: 'example.com',
    };
    const stack = new Route53Stack(app, 'TestRoute53StackTags', {
      config: configWithZone,
      env,
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::Route53::HostedZone', {
      HostedZoneTags: Match.arrayWith([
        { Key: 'Name', Value: 'example.com' },
      ]),
    });
    template.hasResourceProperties('AWS::Route53::HostedZone', {
      HostedZoneTags: Match.arrayWith([
        { Key: 'EnvType', Value: 'dev' },
      ]),
    });
  });

  test('creates A record alias when domainName is configured', () => {
    const app = new cdk.App();
    const configWithDomain: EnvironmentConfig = {
      ...devConfig,
      hostedZoneName: 'example.com',
      domainName: 'app.example.com',
    };
    const stack = new Route53Stack(app, 'TestRoute53StackAlias', {
      config: configWithDomain,
      env,
    });
    const template = Template.fromStack(stack);

    template.hasResourceProperties('AWS::Route53::RecordSet', {
      Name: 'app.example.com.',
      Type: 'A',
      AliasTarget: Match.objectLike({
        HostedZoneId: 'Z2FDTNDATAQYW2',
      }),
    });
    template.resourceCountIs('AWS::Route53::RecordSet', 1);
  });

  test('does not create A record when domainName is not set', () => {
    const app = new cdk.App();
    const configWithZone: EnvironmentConfig = {
      ...devConfig,
      hostedZoneName: 'example.com',
    };
    const stack = new Route53Stack(app, 'TestRoute53StackNoAlias', {
      config: configWithZone,
      env,
    });
    const template = Template.fromStack(stack);
    template.resourceCountIs('AWS::Route53::RecordSet', 0);
  });
});
