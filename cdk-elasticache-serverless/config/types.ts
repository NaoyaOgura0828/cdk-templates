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

  // ElastiCache
  readonly majorEngineVersion: string;
  readonly userGroupId?: string;
  readonly snapshotRetentionLimit: number;
  readonly dailySnapshotTime: string;
  readonly dataStorageMinimum: number;
  readonly dataStorageMaximum: number;
  readonly ecpuPerSecondMinimum: number;
  readonly ecpuPerSecondMaximum: number;
  readonly finalSnapshotName?: string;
}
