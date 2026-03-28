export type EnvType = 'dev' | 'prod';

export interface GuardDutyConfig {
  readonly findingPublishingFrequency: 'FIFTEEN_MINUTES' | 'ONE_HOUR' | 'SIX_HOURS';
  readonly enableS3Logs: boolean;
  readonly enableEksAudit: boolean;
  readonly enableMalwareProtection: boolean;
  readonly enableRdsLogin: boolean;
  readonly enableLambdaNetworkActivity: boolean;
}

export interface SecurityHubConfig {
  readonly enableFoundationalBestPractices: boolean;
  readonly enableCisBenchmark: boolean;
  readonly autoEnableControls: boolean;
}

export interface ConfigRecorderConfig {
  readonly deliveryFrequency: 'One_Hour' | 'Three_Hours' | 'Six_Hours' | 'Twelve_Hours' | 'TwentyFour_Hours';
  readonly enableGlobalResources: boolean;
}

export interface NotificationConfig {
  readonly notificationEmail: string;
  readonly enableSlackNotification: boolean;
  readonly slackWorkspaceId?: string;
  readonly slackChannelId?: string;
  readonly minimumSeverity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // GuardDuty
  readonly guardDuty: GuardDutyConfig;

  // Security Hub
  readonly securityHub: SecurityHubConfig;

  // AWS Config
  readonly configRecorder: ConfigRecorderConfig;

  // Notification
  readonly notification: NotificationConfig;
}
