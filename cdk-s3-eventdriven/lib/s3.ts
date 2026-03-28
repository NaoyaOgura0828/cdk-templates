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

    // Source S3 Bucket
    new s3.Bucket(this, 'SourceBucket', {
      bucketName: n.sourceBucketName(config.account, config.sourceBucketSuffix),
      versioned: config.enableVersioning,
      encryption: s3.BucketEncryption.S3_MANAGED,
      eventBridgeEnabled: true,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    // Processed S3 Bucket (optional)
    if (config.enableProcessedBucket) {
      new s3.Bucket(this, 'ProcessedBucket', {
        bucketName: n.processedBucketName(config.account),
        versioned: config.enableVersioning,
        encryption: s3.BucketEncryption.S3_MANAGED,
        blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
        removalPolicy: cdk.RemovalPolicy.RETAIN,
      });
    }

    cdk.Tags.of(this).add('Name', `${n.prefix}-s3`);
    cdk.Tags.of(this).add('SystemName', n.sys);
    cdk.Tags.of(this).add('EnvType', config.envType);
  }
}
