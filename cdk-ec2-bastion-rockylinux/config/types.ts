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

  // Security Group
  readonly sshCidrIp: string;

  // EC2 Bastion
  readonly amiId: string;
  readonly instanceType: string;
  readonly keyName: string;
  readonly volumeSize: number;
  readonly volumeType: string;
  readonly iops: number;
  readonly throughput: number;
  readonly isDeleteOnTermination: boolean;
  readonly isEncrypted: boolean;
  readonly hostnameType: string;
  readonly isEnableResourceNameDnsARecord: boolean;
  readonly isEnableResourceNameDnsAAAARecord: boolean;
  readonly autoRecovery: string;
  readonly instanceInitiatedShutdownBehavior: string;
  readonly isHibernation: boolean;
  readonly isDisableApiTermination: boolean;
  readonly isDisableApiStop: boolean;
  readonly isDetailedMonitoring: boolean;
  readonly isEbsOptimized: boolean;
  readonly capacityReservationPreference: string;
  readonly tenancy: string;
  readonly isNitroEnclave: boolean;
  readonly metadataHttpEndpoint: string;
  readonly metadataHttpTokens: string;
  readonly instanceMetadataTags: string;
}
