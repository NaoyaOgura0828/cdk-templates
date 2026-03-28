import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Vault
  useCustomKmsKey: false,
  enableVaultLock: false,
  vaultLockMinRetentionDays: 1,
  vaultLockMaxRetentionDays: 365,
  vaultLockChangeableForDays: 3,
  denyDeletePolicy: false,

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
    enabled: false,
    scheduleExpression: 'cron(0 5 1 * ? *)',
    deleteAfterDays: 365,
    moveToColdStorageAfterDays: 30,
  },

  // Selection
  backupTagKey: 'Backup',
  backupTagValue: 'true',

  // Notification
  notificationEmail: 'backup-dev@example.com',
};
