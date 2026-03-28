import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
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
    deliveryFrequency: 'Three_Hours',
    enableGlobalResources: true,
  },

  // Notification
  notification: {
    notificationEmail: 'security-alerts-prod@example.com',
    enableSlackNotification: true,
    slackWorkspaceId: 'T0000000000',
    slackChannelId: 'C0000000000',
    minimumSeverity: 'HIGH',
  },
};
