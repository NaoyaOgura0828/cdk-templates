import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Network
  vpcCidrBlock: '10.1.0.0/16',
  subnetPublicCidrBlock1a: '10.1.1.0/24',
  subnetPublicCidrBlock1d: '10.1.2.0/24',
  subnetPrivateCidrBlock1a: '10.1.10.0/24',
  subnetPrivateCidrBlock1d: '10.1.20.0/24',
  isCreateNatGateway: true,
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
  isDisableApiTermination: true,
  isDisableApiStop: false,
  isDetailedMonitoring: true,
  isEbsOptimized: false,
  capacityReservationPreference: 'none',
  tenancy: 'default',
  isNitroEnclave: false,
  metadataHttpEndpoint: 'enabled',
  metadataHttpTokens: 'required',
  instanceMetadataTags: 'disabled',
};
