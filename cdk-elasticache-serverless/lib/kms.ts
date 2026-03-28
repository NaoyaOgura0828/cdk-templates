import * as cdk from 'aws-cdk-lib';
import * as kms from 'aws-cdk-lib/aws-kms';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface KmsStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class KmsStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: KmsStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    const key = new kms.CfnKey(this, 'KmsElasticacheServerlessRedis', {
      enabled: true,
      keySpec: 'SYMMETRIC_DEFAULT',
      keyUsage: 'ENCRYPT_DECRYPT',
      origin: 'AWS_KMS',
      multiRegion: true,
      description: n.kmsKeyDescription,
      keyPolicy: {
        Version: '2012-10-17',
        Statement: [
          {
            Sid: 'Enable IAM User Permissions',
            Effect: 'Allow',
            Action: ['kms:*'],
            Resource: '*',
            Principal: {
              AWS: [`arn:aws:iam::${this.account}:root`],
            },
          },
        ],
      },
      enableKeyRotation: true,
      tags: [
        { key: 'Name', value: n.kmsKeyDescription },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    new kms.CfnAlias(this, 'KmsAliasElasticacheServerlessRedis', {
      targetKeyId: key.ref,
      aliasName: n.kmsKeyAlias,
    });
  }
}
