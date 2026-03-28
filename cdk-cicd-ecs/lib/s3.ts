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
    const bucketName = n.artifactBucketName(config.account);

    const bucket = new s3.Bucket(this, 'ArtifactBucket', {
      bucketName,
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
      lifecycleRules: [
        { id: 'ExpireOldArtifacts', enabled: true, expiration: cdk.Duration.days(30) },
      ],
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });

    cdk.Tags.of(bucket).add('Name', bucketName);
    cdk.Tags.of(bucket).add('SystemName', n.sys);
    cdk.Tags.of(bucket).add('EnvType', config.envType);
  }
}
