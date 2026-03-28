import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // GuardDuty
  guardDuty: {
    findingPublishingFrequency: 'FIFTEEN_MINUTES',
    enableS3Logs: true,
    enableEksAudit: true,
    enableMalwareProtection: true,
    enableRdsLogin: true,
    enableLambdaNetworkActivity: true,
  },

  // Security Hub
  securityHub: {
    enableFoundationalBestPractices: true,
    enableCisBenchmark: true,
    autoEnableControls: true,
  },

  // AWS Config
  configRecorder: {
    deliveryFrequency: 'Six_Hours',
    enableGlobalResources: true,
  },

  // Notification
  notification: {
    notificationEmail: 'security-alerts@example.com',
    enableSlackNotification: false,
    minimumSeverity: 'HIGH',
  },
};
