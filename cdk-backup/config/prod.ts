import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Vault
  useCustomKmsKey: true,
  enableVaultLock: true,
  vaultLockMinRetentionDays: 7,
  vaultLockMaxRetentionDays: 3650,
  vaultLockChangeableForDays: 7,
  denyDeletePolicy: true,

  // Backup Plan
  dailyRule: {
    enabled: true,
    scheduleExpression: 'cron(0 5 ? * * *)',
    deleteAfterDays: 35,
  },
  weeklyRule: {
    enabled: true,
    scheduleExpression: 'cron(0 5 ? * 1 *)',
    deleteAfterDays: 90,
  },
  monthlyRule: {
    enabled: true,
    scheduleExpression: 'cron(0 5 1 * ? *)',
    deleteAfterDays: 3650,
    moveToColdStorageAfterDays: 90,
  },

  // Selection
  backupTagKey: 'Backup',
  backupTagValue: 'true',

  // Notification
  notificationEmail: 'backup-prod@example.com',
};
