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

  // ALB
  readonly albIpAddressType: 'ipv4' | 'dualstack';
  readonly albIsHttp2Enabled: boolean;
  readonly albIdleTimeoutSeconds: number;
  readonly albClientKeepAliveSeconds: number;
  readonly albDesyncMitigationMode: string;
  readonly albXffHeaderProcessingMode: string;
  readonly albIsXffClientPortEnabled: boolean;
  readonly albIsPreserveHostHeaderEnabled: boolean;
  readonly albIsDeletionProtectionEnabled: boolean;
  readonly albIsTlsVersionAndCipherSuiteEnabled: boolean;
  readonly albIsWafFailOpenEnabled: boolean;
  readonly albIsAccessLogsEnabled: boolean;
  readonly albIsConnectionLogsEnabled: boolean;

  // Target Group
  readonly tgHealthCheckPath: string;
  readonly tgHealthCheckIntervalSeconds: number;
  readonly tgHealthCheckTimeoutSeconds: number;
  readonly tgHealthyThresholdCount: number;
  readonly tgUnhealthyThresholdCount: number;

  // ASG
  readonly asgMinSize: number;
  readonly asgMaxSize: number;
  readonly asgDesiredCapacity: number;
  readonly asgHealthCheckGracePeriod: number;

  // Windows EC2
  readonly windowsAmiId: string;
  readonly windowsInstanceType: string;
  readonly windowsKeyName: string;
  readonly windowsVolumeSize: number;
  readonly windowsVolumeType: string;
  readonly windowsIops: number;
  readonly windowsThroughput: number;
  readonly windowsHttpTokens: string;
  readonly windowsHttpEndpoint: string;
  readonly windowsInstanceMetadataTags: string;
  readonly windowsIsDisableApiTermination: boolean;
  readonly windowsIsDetailedMonitoring: boolean;

  // Bastion EC2
  readonly bastionAmiId: string;
  readonly bastionInstanceType: string;
  readonly bastionKeyName: string;
  readonly bastionVolumeSize: number;
  readonly bastionVolumeType: string;
  readonly bastionIops: number;
  readonly bastionThroughput: number;
  readonly bastionHttpTokens: string;
  readonly bastionHttpEndpoint: string;
  readonly bastionInstanceMetadataTags: string;
  readonly bastionIsDisableApiTermination: boolean;
  readonly bastionIsDetailedMonitoring: boolean;
}
