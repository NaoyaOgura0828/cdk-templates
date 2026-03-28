import * as cdk from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface IamRoleStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class IamRoleStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: IamRoleStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // AWS Backup Service Role
    const backupServiceRole = new iam.Role(this, 'BackupServiceRole', {
      roleName: n.backupServiceRoleName,
      assumedBy: new iam.ServicePrincipal('backup.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSBackupServiceRolePolicyForBackup'),
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSBackupServiceRolePolicyForRestores'),
      ],
    });

    // SNS Publish permissions for backup notifications
    new iam.ManagedPolicy(this, 'BackupSnsPublishPolicy', {
      managedPolicyName: `${n.prefix}-iam-policy-backup-sns-publish`,
      roles: [backupServiceRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowSnsPublish',
          actions: ['sns:Publish'],
          resources: [
            n.snsTopicArn(config.account, config.region),
          ],
        }),
      ],
    });

    cdk.Tags.of(this).add('Name', `${n.prefix}-iam-role`);
    cdk.Tags.of(this).add('SystemName', n.sys);
    cdk.Tags.of(this).add('EnvType', config.envType);
  }
}
