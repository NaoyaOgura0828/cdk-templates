import * as cdk from 'aws-cdk-lib';
import * as kms from 'aws-cdk-lib/aws-kms';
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

    // Multi-region KMS key for EKS secrets encryption
    const kmsKey = new kms.CfnKey(this, 'KmsEks', {
      enabled: true,
      keySpec: 'SYMMETRIC_DEFAULT',
      keyUsage: 'ENCRYPT_DECRYPT',
      origin: 'AWS_KMS',
      multiRegion: true,
      description: n.kmsEksName,
      keyPolicy: {
        Version: '2012-10-17',
        Statement: [
          {
            Sid: 'Enable IAM User Permissions',
            Effect: 'Allow',
            Action: ['kms:*'],
            Resource: '*',
            Principal: {
              AWS: [`arn:aws:iam::${config.account}:root`],
            },
          },
        ],
      },
      enableKeyRotation: true,
      tags: [
        { key: 'Name', value: n.kmsEksName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    new kms.CfnAlias(this, 'KmsAliasEks', {
      targetKeyId: kmsKey.ref,
      aliasName: n.kmsEksAlias,
    });
  }
}
