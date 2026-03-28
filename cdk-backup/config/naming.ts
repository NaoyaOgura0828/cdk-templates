import { EnvType } from './types';

const SYS = 'backup';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,
    backupServiceRoleName: `${p}-iam-role-backup-service`,
    backupVaultName: `${p}-backup-vault`,
    kmsKeyAlias: `alias/${p}-backup-vault-key`,
    snsTopicName: `${p}-sns-backup-notification`,
    backupPlanName: `${p}-backup-plan`,
    backupSelectionName: `${p}-backup-selection`,
    roleArn: (account: string, roleName: string) =>
      `arn:aws:iam::${account}:role/${roleName}`,
    snsTopicArn: (account: string, region: string) =>
      `arn:aws:sns:${region}:${account}:${p}-sns-backup-notification`,
  };
}
