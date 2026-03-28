import * as cdk from 'aws-cdk-lib';
import * as backup from 'aws-cdk-lib/aws-backup';
import * as kms from 'aws-cdk-lib/aws-kms';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subscriptions from 'aws-cdk-lib/aws-sns-subscriptions';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface BackupVaultStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class BackupVaultStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: BackupVaultStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // KMS Key (optional: customer-managed or AWS managed)
    let encryptionKeyArn: string | undefined;
    if (config.useCustomKmsKey) {
      const key = new kms.Key(this, 'BackupVaultKey', {
        alias: n.kmsKeyAlias,
        description: `KMS key for ${n.backupVaultName}`,
        enableKeyRotation: true,
        removalPolicy: cdk.RemovalPolicy.RETAIN,
      });
      encryptionKeyArn = key.keyArn;
    }

    // Vault lock configuration (optional)
    const lockConfiguration = config.enableVaultLock
      ? {
          minRetentionDays: config.vaultLockMinRetentionDays,
          maxRetentionDays: config.vaultLockMaxRetentionDays,
          changeableForDays: config.vaultLockChangeableForDays,
        }
      : undefined;

    // SNS Topic for backup notifications
    const topic = new sns.Topic(this, 'BackupNotificationTopic', {
      topicName: n.snsTopicName,
      displayName: `${n.prefix} Backup Notifications`,
    });

    // Allow AWS Backup to publish to the SNS topic
    topic.addToResourcePolicy(
      new iam.PolicyStatement({
        sid: 'AllowBackupPublish',
        actions: ['sns:Publish'],
        principals: [new iam.ServicePrincipal('backup.amazonaws.com')],
        resources: [topic.topicArn],
      }),
    );

    // Email subscription
    if (config.notificationEmail) {
      topic.addSubscription(
        new subscriptions.EmailSubscription(config.notificationEmail),
      );
    }

    // Vault access policy: deny delete for non-admin
    const accessPolicy = config.denyDeletePolicy
      ? {
          Version: '2012-10-17',
          Statement: [
            {
              Sid: 'DenyDeleteRecoveryPoint',
              Effect: 'Deny',
              Principal: '*',
              Action: [
                'backup:DeleteRecoveryPoint',
                'backup:UpdateRecoveryPointLifecycle',
              ],
              Resource: '*',
              Condition: {
                StringNotEquals: {
                  'aws:PrincipalArn': `arn:aws:iam::${this.account}:root`,
                },
              },
            },
          ],
        }
      : undefined;

    // Backup Vault with notifications (L1 CfnBackupVault)
    new backup.CfnBackupVault(this, 'BackupVault', {
      backupVaultName: n.backupVaultName,
      ...(encryptionKeyArn && { encryptionKeyArn }),
      ...(lockConfiguration && { lockConfiguration }),
      ...(accessPolicy && { accessPolicy }),
      notifications: {
        backupVaultEvents: [
          'BACKUP_JOB_COMPLETED',
          'BACKUP_JOB_FAILED',
          'RESTORE_JOB_COMPLETED',
        ],
        snsTopicArn: topic.topicArn,
      },
    });

    cdk.Tags.of(this).add('Name', `${n.prefix}-backup-vault`);
    cdk.Tags.of(this).add('SystemName', n.sys);
    cdk.Tags.of(this).add('EnvType', config.envType);
  }
}
