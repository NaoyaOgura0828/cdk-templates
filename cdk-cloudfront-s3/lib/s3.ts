import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface S3StackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class S3Stack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: S3StackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Access log bucket (optional)
    if (config.enableAccessLogging) {
      const logBucket = new s3.CfnBucket(this, 'AccessLogBucket', {
        bucketName: n.accessLogBucketName(config.account, config.bucketSuffix),
        bucketEncryption: {
          serverSideEncryptionConfiguration: [
            {
              serverSideEncryptionByDefault: {
                sseAlgorithm: 'AES256',
              },
            },
          ],
        },
        publicAccessBlockConfiguration: {
          blockPublicAcls: true,
          blockPublicPolicy: true,
          ignorePublicAcls: true,
          restrictPublicBuckets: true,
        },
        ownershipControls: {
          rules: [{ objectOwnership: 'BucketOwnerPreferred' }],
        },
        tags: [
          { key: 'Name', value: n.accessLogBucketName(config.account, config.bucketSuffix) },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });
      logBucket.applyRemovalPolicy(
        config.envType === 'prod'
          ? cdk.RemovalPolicy.RETAIN
          : cdk.RemovalPolicy.DESTROY,
      );
    }

    // Content bucket for static site
    const contentBucket = new s3.CfnBucket(this, 'ContentBucket', {
      bucketName: n.contentBucketName(config.account, config.bucketSuffix),
      versioningConfiguration: config.enableVersioning
        ? { status: 'Enabled' }
        : undefined,
      bucketEncryption: {
        serverSideEncryptionConfiguration: [
          {
            serverSideEncryptionByDefault: {
              sseAlgorithm: 'AES256',
            },
          },
        ],
      },
      publicAccessBlockConfiguration: {
        blockPublicAcls: true,
        blockPublicPolicy: true,
        ignorePublicAcls: true,
        restrictPublicBuckets: true,
      },
      corsConfiguration: {
        corsRules: [
          {
            allowedMethods: ['GET', 'HEAD'],
            allowedOrigins: ['*'],
            allowedHeaders: ['*'],
            maxAge: 3600,
          },
        ],
      },
      tags: [
        { key: 'Name', value: n.contentBucketName(config.account, config.bucketSuffix) },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
    contentBucket.applyRemovalPolicy(
      config.envType === 'prod'
        ? cdk.RemovalPolicy.RETAIN
        : cdk.RemovalPolicy.DESTROY,
    );
  }
}
