import * as cdk from 'aws-cdk-lib';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as wafv2 from 'aws-cdk-lib/aws-wafv2';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as firehose from 'aws-cdk-lib/aws-kinesisfirehose';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface WafLoggingStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class WafLoggingStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: WafLoggingStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // CloudWatch Logs log group for WAF logs (name must start with aws-waf-logs-)
    const logGroup = new logs.LogGroup(this, 'WafLogGroup', {
      logGroupName: n.wafLogGroupName,
      retention: config.logRetentionDays
        ? (config.logRetentionDays as logs.RetentionDays)
        : logs.RetentionDays.INFINITE,
      removalPolicy: cdk.RemovalPolicy.DESTROY,
    });
    cdk.Tags.of(logGroup).add('Name', n.wafLogGroupName);
    cdk.Tags.of(logGroup).add('SystemName', n.sys);
    cdk.Tags.of(logGroup).add('EnvType', config.envType);

    // Look up WebACL ARN via naming convention (no cross-stack reference)
    const webAclArn = `arn:aws:wafv2:${config.region}:${config.account}:global/webacl/${n.webAclName}/*`;

    // WAF Logging Configuration
    new wafv2.CfnLoggingConfiguration(this, 'WafLoggingConfig', {
      resourceArn: webAclArn,
      logDestinationConfigs: [logGroup.logGroupArn],
      redactedFields: [
        {
          singleHeader: { name: 'cookie' },
        },
        {
          singleHeader: { name: 'authorization' },
        },
      ],
    });

    // Optional: Kinesis Firehose delivery stream to S3 for long-term storage
    if (config.enableS3Archiving) {
      const archiveBucket = new s3.Bucket(this, 'WafLogArchiveBucket', {
        bucketName: n.firehoseBucketName(config.account),
        encryption: s3.BucketEncryption.S3_MANAGED,
        blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
        enforceSSL: true,
        removalPolicy: cdk.RemovalPolicy.RETAIN,
        lifecycleRules: [
          {
            transitions: [
              {
                storageClass: s3.StorageClass.GLACIER,
                transitionAfter: cdk.Duration.days(90),
              },
            ],
          },
        ],
      });
      cdk.Tags.of(archiveBucket).add(
        'Name',
        n.firehoseBucketName(config.account),
      );
      cdk.Tags.of(archiveBucket).add('SystemName', n.sys);
      cdk.Tags.of(archiveBucket).add('EnvType', config.envType);

      // IAM Role for Firehose
      const firehoseRole = new iam.Role(this, 'FirehoseRole', {
        roleName: n.firehoseRoleName,
        assumedBy: new iam.ServicePrincipal('firehose.amazonaws.com'),
      });
      firehoseRole.addToPolicy(
        new iam.PolicyStatement({
          actions: [
            's3:AbortMultipartUpload',
            's3:GetBucketLocation',
            's3:GetObject',
            's3:ListBucket',
            's3:ListBucketMultipartUploads',
            's3:PutObject',
          ],
          resources: [archiveBucket.bucketArn, `${archiveBucket.bucketArn}/*`],
        }),
      );
      firehoseRole.addToPolicy(
        new iam.PolicyStatement({
          actions: [
            'logs:CreateLogGroup',
            'logs:CreateLogStream',
            'logs:PutLogEvents',
          ],
          resources: ['*'],
        }),
      );
      cdk.Tags.of(firehoseRole).add('Name', n.firehoseRoleName);
      cdk.Tags.of(firehoseRole).add('SystemName', n.sys);
      cdk.Tags.of(firehoseRole).add('EnvType', config.envType);

      // Firehose Delivery Stream
      const deliveryStream = new firehose.CfnDeliveryStream(
        this,
        'WafLogFirehose',
        {
          deliveryStreamName: n.firehoseDeliveryStreamName,
          deliveryStreamType: 'DirectPut',
          s3DestinationConfiguration: {
            bucketArn: archiveBucket.bucketArn,
            roleArn: firehoseRole.roleArn,
            prefix: 'waf-logs/',
            errorOutputPrefix: 'waf-logs-errors/',
            bufferingHints: {
              intervalInSeconds: 300,
              sizeInMBs: 5,
            },
            compressionFormat: 'GZIP',
          },
        },
      );
      cdk.Tags.of(deliveryStream).add(
        'Name',
        n.firehoseDeliveryStreamName,
      );
      cdk.Tags.of(deliveryStream).add('SystemName', n.sys);
      cdk.Tags.of(deliveryStream).add('EnvType', config.envType);
    }
  }
}
