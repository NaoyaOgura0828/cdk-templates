import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // SNS
  sns: {
    notificationEmail: 'dev-alerts@example.com',
    enableSlackNotification: false,
  },

  // Alarms
  alarm: {
    evaluationPeriods: 3,
    period: 300,
    ec2: {
      enabled: true,
      instanceId: 'i-0123456789abcdef0',
      cpuThreshold: 80,
    },
    rds: {
      enabled: true,
      dbClusterIdentifier: 'dev-aurora-cluster',
      cpuThreshold: 80,
    },
    alb: {
      enabled: true,
      loadBalancer: 'app/dev-alb/1234567890abcdef',
      targetGroup: 'targetgroup/dev-tg/1234567890abcdef',
      error5xxThreshold: 10,
      responseTimeThreshold: 3,
    },
    ecs: {
      enabled: true,
      clusterName: 'dev-ecs-cluster',
      serviceName: 'dev-ecs-service',
      cpuThreshold: 80,
      memoryThreshold: 80,
    },
    lambda: {
      enabled: true,
      functionName: 'dev-lambda-function',
      errorThreshold: 5,
      durationThreshold: 10000,
    },
  },

  // Dashboard
  dashboard: {
    dashboardName: 'mon-dev-dashboard',
    widgets: [
      {
        namespace: 'AWS/EC2',
        metrics: ['CPUUtilization', 'NetworkIn', 'NetworkOut'],
        dimensions: { InstanceId: 'i-0123456789abcdef0' },
        period: 300,
      },
      {
        namespace: 'AWS/ECS',
        metrics: ['CPUUtilization', 'MemoryUtilization'],
        dimensions: { ClusterName: 'dev-ecs-cluster', ServiceName: 'dev-ecs-service' },
        period: 300,
      },
      {
        namespace: 'AWS/ApplicationELB',
        metrics: ['RequestCount', 'HTTPCode_ELB_5XX_Count', 'TargetResponseTime'],
        dimensions: { LoadBalancer: 'app/dev-alb/1234567890abcdef' },
        period: 300,
      },
      {
        namespace: 'AWS/RDS',
        metrics: ['CPUUtilization', 'DatabaseConnections', 'FreeableMemory'],
        dimensions: { DBClusterIdentifier: 'dev-aurora-cluster' },
        period: 300,
      },
      {
        namespace: 'AWS/Lambda',
        metrics: ['Invocations', 'Errors', 'Duration'],
        dimensions: { FunctionName: 'dev-lambda-function' },
        period: 300,
      },
    ],
  },
};
