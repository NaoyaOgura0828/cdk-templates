import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Network
  vpcCidrBlock: '10.0.0.0/16',
  subnetPublicCidrBlock1a: '10.0.1.0/24',
  subnetPublicCidrBlock1d: '10.0.2.0/24',
  subnetPrivateCidrBlock1a: '10.0.10.0/24',
  subnetPrivateCidrBlock1d: '10.0.20.0/24',
  isCreateNatGateway: false,
  isEnabledVpcFlowLog: true,

  // RDS
  rdsEngine: 'aurora-postgresql',
  rdsEngineVersion: '16.6',
  rdsMasterUsername: 'postgres',
  rdsDbName: 'appdb',
  rdsBackupRetentionDays: 1,
  rdsDeletionProtection: false,
  rdsMinAcu: 0.5,
  rdsMaxAcu: 2,
  rdsPreferredMaintenanceWindow: 'sun:18:00-sun:18:30',
  rdsPreferredBackupWindow: '17:00-17:30',
  rdsEnablePerformanceInsights: true,
  rdsEnhancedMonitoringInterval: 60,
  rdsAllowedCidr: '10.0.0.0/16',
};
