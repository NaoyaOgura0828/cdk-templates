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
    const bucketName = n.sftpBucketName(config.account, config.s3.bucketSuffix);

    // Lifecycle rules
    const lifecycleRules: s3.LifecycleRule[] = [];
    if (config.s3.lifecycleTransitionDays || config.s3.lifecycleExpirationDays) {
      const rule: s3.LifecycleRule = {
        id: 'SftpLifecycleRule',
        enabled: true,
        ...(config.s3.lifecycleTransitionDays && {
          transitions: [
            {
              storageClass: s3.StorageClass.INFREQUENT_ACCESS,
              transitionAfter: cdk.Duration.days(config.s3.lifecycleTransitionDays),
            },
          ],
        }),
        ...(config.s3.lifecycleExpirationDays && {
          expiration: cdk.Duration.days(config.s3.lifecycleExpirationDays),
        }),
      };
      lifecycleRules.push(rule);
    }

    const bucket = new s3.Bucket(this, 'SftpBucket', {
      bucketName,
      versioned: config.s3.enableVersioning,
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      lifecycleRules,
    });
    cdk.Tags.of(bucket).add('Name', bucketName);
    cdk.Tags.of(bucket).add('SystemName', n.sys);
    cdk.Tags.of(bucket).add('EnvType', config.envType);
  }
}
