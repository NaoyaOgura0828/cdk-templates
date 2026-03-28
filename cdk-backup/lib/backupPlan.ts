import * as cdk from 'aws-cdk-lib';
import * as backup from 'aws-cdk-lib/aws-backup';
import { Construct } from 'constructs';
import { EnvironmentConfig, BackupRuleConfig } from '../config/types';
import { naming } from '../config/naming';

export interface BackupPlanStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class BackupPlanStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: BackupPlanStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    const targetBackupVaultName = n.backupVaultName;
    const iamRoleArn = n.roleArn(config.account, n.backupServiceRoleName);

    // Build backup rules from config
    const rules: backup.CfnBackupPlan.BackupRuleResourceTypeProperty[] = [];

    if (config.dailyRule.enabled) {
      rules.push(this.buildRule('DailyBackup', config.dailyRule, targetBackupVaultName));
    }
    if (config.weeklyRule.enabled) {
      rules.push(this.buildRule('WeeklyBackup', config.weeklyRule, targetBackupVaultName));
    }
    if (config.monthlyRule.enabled) {
      rules.push(this.buildRule('MonthlyBackup', config.monthlyRule, targetBackupVaultName));
    }

    // Backup Plan (L1 CfnBackupPlan)
    const plan = new backup.CfnBackupPlan(this, 'BackupPlan', {
      backupPlan: {
        backupPlanName: n.backupPlanName,
        backupPlanRule: rules,
      },
    });

    // Backup Selection: tag-based
    new backup.CfnBackupSelection(this, 'BackupSelection', {
      backupPlanId: plan.attrBackupPlanId,
      backupSelection: {
        selectionName: n.backupSelectionName,
        iamRoleArn,
        listOfTags: [
          {
            conditionType: 'STRINGEQUALS',
            conditionKey: config.backupTagKey,
            conditionValue: config.backupTagValue,
          },
        ],
      },
    });

    cdk.Tags.of(this).add('Name', `${n.prefix}-backup-plan`);
    cdk.Tags.of(this).add('SystemName', n.sys);
    cdk.Tags.of(this).add('EnvType', config.envType);
  }

  private buildRule(
    ruleName: string,
    ruleConfig: BackupRuleConfig,
    targetBackupVaultName: string,
  ): backup.CfnBackupPlan.BackupRuleResourceTypeProperty {
    const lifecycle: backup.CfnBackupPlan.LifecycleResourceTypeProperty = {
      deleteAfterDays: ruleConfig.deleteAfterDays,
      ...(ruleConfig.moveToColdStorageAfterDays !== undefined && {
        moveToColdStorageAfterDays: ruleConfig.moveToColdStorageAfterDays,
      }),
    };

    return {
      ruleName,
      targetBackupVault: targetBackupVaultName,
      scheduleExpression: ruleConfig.scheduleExpression,
      lifecycle,
    };
  }
}
