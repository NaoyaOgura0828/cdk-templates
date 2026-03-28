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

  // Security Group
  sshCidrIp: '0.0.0.0/0',

  // EC2 Bastion
  amiId: 'ami-0940718254cbd517b',
  instanceType: 't3.small',
  keyName: 'template-key',
  volumeSize: 30,
  volumeType: 'gp3',
  iops: 3000,
  throughput: 125,
  isDeleteOnTermination: true,
  isEncrypted: true,
  hostnameType: 'ip-name',
  isEnableResourceNameDnsARecord: false,
  isEnableResourceNameDnsAAAARecord: false,
  autoRecovery: 'default',
  instanceInitiatedShutdownBehavior: 'stop',
  isHibernation: false,
  isDisableApiTermination: false,
  isDisableApiStop: false,
  isDetailedMonitoring: true,
  isEbsOptimized: false,
  capacityReservationPreference: 'none',
  tenancy: 'default',
  isNitroEnclave: false,
  metadataHttpEndpoint: 'enabled',
  metadataHttpTokens: 'optional',
  instanceMetadataTags: 'disabled',
};
