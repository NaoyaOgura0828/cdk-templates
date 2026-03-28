import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // SNS
  sns: {
    notificationEmail: 'prod-alerts@example.com',
    enableSlackNotification: true,
    slackWorkspaceId: 'T0123456789',
    slackChannelId: 'C0123456789',
  },

  // Alarms - higher thresholds for prod
  alarm: {
    evaluationPeriods: 5,
    period: 60,
    ec2: {
      enabled: true,
      instanceId: 'i-0abcdef1234567890',
      cpuThreshold: 90,
    },
    rds: {
      enabled: true,
      dbClusterIdentifier: 'prod-aurora-cluster',
      cpuThreshold: 90,
    },
    alb: {
      enabled: true,
      loadBalancer: 'app/prod-alb/abcdef1234567890',
      targetGroup: 'targetgroup/prod-tg/abcdef1234567890',
      error5xxThreshold: 5,
      responseTimeThreshold: 1,
    },
    ecs: {
      enabled: true,
      clusterName: 'prod-ecs-cluster',
      serviceName: 'prod-ecs-service',
      cpuThreshold: 85,
      memoryThreshold: 85,
    },
    lambda: {
      enabled: true,
      functionName: 'prod-lambda-function',
      errorThreshold: 1,
      durationThreshold: 5000,
    },
  },

  // Dashboard
  dashboard: {
    dashboardName: 'mon-prod-dashboard',
    widgets: [
      {
        namespace: 'AWS/EC2',
        metrics: ['CPUUtilization', 'NetworkIn', 'NetworkOut', 'DiskReadOps', 'DiskWriteOps'],
        dimensions: { InstanceId: 'i-0abcdef1234567890' },
        period: 60,
      },
      {
        namespace: 'AWS/ECS',
        metrics: ['CPUUtilization', 'MemoryUtilization'],
        dimensions: { ClusterName: 'prod-ecs-cluster', ServiceName: 'prod-ecs-service' },
        period: 60,
      },
      {
        namespace: 'AWS/ApplicationELB',
        metrics: ['RequestCount', 'HTTPCode_ELB_5XX_Count', 'TargetResponseTime'],
        dimensions: { LoadBalancer: 'app/prod-alb/abcdef1234567890' },
        period: 60,
      },
      {
        namespace: 'AWS/RDS',
        metrics: ['CPUUtilization', 'DatabaseConnections', 'FreeableMemory'],
        dimensions: { DBClusterIdentifier: 'prod-aurora-cluster' },
        period: 60,
      },
      {
        namespace: 'AWS/Lambda',
        metrics: ['Invocations', 'Errors', 'Duration'],
        dimensions: { FunctionName: 'prod-lambda-function' },
        period: 60,
      },
    ],
  },
};
