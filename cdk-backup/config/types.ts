export type EnvType = 'dev' | 'prod';

export interface BackupRuleConfig {
  readonly enabled: boolean;
  readonly scheduleExpression: string;
  readonly deleteAfterDays: number;
  readonly moveToColdStorageAfterDays?: number;
}

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // Vault
  readonly useCustomKmsKey: boolean;
  readonly enableVaultLock: boolean;
  readonly vaultLockMinRetentionDays: number;
  readonly vaultLockMaxRetentionDays: number;
  readonly vaultLockChangeableForDays: number;
  readonly denyDeletePolicy: boolean;

  // Backup Plan
  readonly dailyRule: BackupRuleConfig;
  readonly weeklyRule: BackupRuleConfig;
  readonly monthlyRule: BackupRuleConfig;

  // Selection
  readonly backupTagKey: string;
  readonly backupTagValue: string;

  // Notification
  readonly notificationEmail: string;
}
