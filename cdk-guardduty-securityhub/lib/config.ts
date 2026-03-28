import * as cdk from 'aws-cdk-lib';
import * as config from 'aws-cdk-lib/aws-config';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface ConfigStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class ConfigStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: ConfigStackProps) {
    super(scope, id, props);

    const { config: envConfig } = props;
    const n = naming(envConfig.envType);
    const cr = envConfig.configRecorder;

    // S3 Bucket for Config
    const bucketName = n.configBucketName(envConfig.account);
    const configBucket = new s3.Bucket(this, 'ConfigBucket', {
      bucketName,
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      lifecycleRules: [
        {
          id: 'ExpireOldConfigSnapshots',
          enabled: true,
          expiration: cdk.Duration.days(365),
        },
      ],
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      enforceSSL: true,
    });
    cdk.Tags.of(configBucket).add('Name', bucketName);
    cdk.Tags.of(configBucket).add('SystemName', n.sys);
    cdk.Tags.of(configBucket).add('EnvType', envConfig.envType);

    // IAM Role for Config Recorder
    const configRole = new iam.Role(this, 'ConfigRecorderRole', {
      roleName: n.configRoleName,
      assumedBy: new iam.ServicePrincipal('config.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWS_ConfigRole'),
      ],
    });

    configBucket.grantPut(configRole);

    cdk.Tags.of(configRole).add('Name', n.configRoleName);
    cdk.Tags.of(configRole).add('SystemName', n.sys);
    cdk.Tags.of(configRole).add('EnvType', envConfig.envType);

    // Config Recorder
    new config.CfnConfigurationRecorder(this, 'ConfigRecorder', {
      name: n.configRecorderName,
      roleArn: configRole.roleArn,
      recordingGroup: {
        allSupported: true,
        includeGlobalResourceTypes: cr.enableGlobalResources,
      },
    });

    // Delivery Channel
    const deliveryFrequencyMap: Record<string, string> = {
      One_Hour: 'One_Hour',
      Three_Hours: 'Three_Hours',
      Six_Hours: 'Six_Hours',
      Twelve_Hours: 'Twelve_Hours',
      TwentyFour_Hours: 'TwentyFour_Hours',
    };

    new config.CfnDeliveryChannel(this, 'DeliveryChannel', {
      name: n.configDeliveryChannelName,
      s3BucketName: configBucket.bucketName,
      configSnapshotDeliveryProperties: {
        deliveryFrequency: deliveryFrequencyMap[cr.deliveryFrequency],
      },
    });
  }
}
