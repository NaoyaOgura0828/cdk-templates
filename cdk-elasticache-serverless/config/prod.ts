import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Network
  vpcCidrBlock: '10.0.0.0/16',
  subnetPublicCidrBlock1a: '10.0.1.0/24',
  subnetPublicCidrBlock1d: '10.0.2.0/24',
  subnetPrivateCidrBlock1a: '10.0.10.0/24',
  subnetPrivateCidrBlock1d: '10.0.20.0/24',
  isCreateNatGateway: true,
  isEnabledVpcFlowLog: true,

  // ElastiCache
  majorEngineVersion: '7',
  snapshotRetentionLimit: 7,
  dailySnapshotTime: '16:00',
  dataStorageMinimum: 1,
  dataStorageMaximum: 10,
  ecpuPerSecondMinimum: 1000,
  ecpuPerSecondMaximum: 10000,
  finalSnapshotName: 'template-prod-redis-final-snapshot',
};
