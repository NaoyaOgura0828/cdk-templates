export type EnvType = 'dev' | 'prod';

/** Per-service alarm configuration */
export interface Ec2AlarmConfig {
  readonly enabled: boolean;
  readonly instanceId: string;
  readonly cpuThreshold: number;
}

export interface RdsAlarmConfig {
  readonly enabled: boolean;
  readonly dbClusterIdentifier: string;
  readonly cpuThreshold: number;
}

export interface AlbAlarmConfig {
  readonly enabled: boolean;
  readonly loadBalancer: string;
  readonly targetGroup: string;
  readonly error5xxThreshold: number;
  readonly responseTimeThreshold: number;
}

export interface EcsAlarmConfig {
  readonly enabled: boolean;
  readonly clusterName: string;
  readonly serviceName: string;
  readonly cpuThreshold: number;
  readonly memoryThreshold: number;
}

export interface LambdaAlarmConfig {
  readonly enabled: boolean;
  readonly functionName: string;
  readonly errorThreshold: number;
  readonly durationThreshold: number;
}

export interface AlarmConfig {
  readonly evaluationPeriods: number;
  readonly period: number;
  readonly ec2: Ec2AlarmConfig;
  readonly rds: RdsAlarmConfig;
  readonly alb: AlbAlarmConfig;
  readonly ecs: EcsAlarmConfig;
  readonly lambda: LambdaAlarmConfig;
}

/** Dashboard widget definition */
export interface DashboardWidgetConfig {
  readonly namespace: string;
  readonly metrics: string[];
  readonly dimensions: Record<string, string>;
  readonly period: number;
}

export interface DashboardConfig {
  readonly dashboardName: string;
  readonly widgets: DashboardWidgetConfig[];
}

/** SNS configuration */
export interface SnsConfig {
  readonly notificationEmail: string;
  readonly enableSlackNotification: boolean;
  readonly slackWorkspaceId?: string;
  readonly slackChannelId?: string;
}

/** Top-level environment configuration */
export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;
  readonly sns: SnsConfig;
  readonly alarm: AlarmConfig;
  readonly dashboard: DashboardConfig;
}
