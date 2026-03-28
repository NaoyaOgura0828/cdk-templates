export type EnvType = 'dev' | 'prod';

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // Network
  readonly vpcCidrBlock: string;
  readonly subnetPublicCidrBlock1a: string;
  readonly subnetPublicCidrBlock1d: string;
  readonly subnetPrivateCidrBlock1a: string;
  readonly subnetPrivateCidrBlock1d: string;
  readonly isCreateNatGateway: boolean;
  readonly isEnabledVpcFlowLog: boolean;

  // RDS
  readonly rdsEngine: string;
  readonly rdsEngineVersion: string;
  readonly rdsMasterUsername: string;
  readonly rdsDbName: string;
  readonly rdsBackupRetentionDays: number;
  readonly rdsDeletionProtection: boolean;
  readonly rdsMinAcu: number;
  readonly rdsMaxAcu: number;
  readonly rdsPreferredMaintenanceWindow: string;
  readonly rdsPreferredBackupWindow: string;
  readonly rdsEnablePerformanceInsights: boolean;
  readonly rdsEnhancedMonitoringInterval: 0 | 1 | 5 | 10 | 15 | 30 | 60;
  readonly rdsAllowedCidr: string;
}
