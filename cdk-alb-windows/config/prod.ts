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

  // ALB
  albIpAddressType: 'ipv4',
  albIsHttp2Enabled: true,
  albIdleTimeoutSeconds: 60,
  albClientKeepAliveSeconds: 3600,
  albDesyncMitigationMode: 'defensive',
  albXffHeaderProcessingMode: 'append',
  albIsXffClientPortEnabled: false,
  albIsPreserveHostHeaderEnabled: false,
  albIsDeletionProtectionEnabled: true,
  albIsTlsVersionAndCipherSuiteEnabled: false,
  albIsWafFailOpenEnabled: false,
  albIsAccessLogsEnabled: false,
  albIsConnectionLogsEnabled: false,

  // Target Group
  tgHealthCheckPath: '/',
  tgHealthCheckIntervalSeconds: 30,
  tgHealthCheckTimeoutSeconds: 10,
  tgHealthyThresholdCount: 5,
  tgUnhealthyThresholdCount: 8,

  // ASG
  asgMinSize: 1,
  asgMaxSize: 2,
  asgDesiredCapacity: 1,
  asgHealthCheckGracePeriod: 300,

  // Windows EC2
  windowsAmiId: 'ami-0da627640b8e12ab3',
  windowsInstanceType: 'm5a.large',
  windowsKeyName: 'template-key',
  windowsVolumeSize: 30,
  windowsVolumeType: 'gp3',
  windowsIops: 3000,
  windowsThroughput: 125,
  windowsHttpTokens: 'required',
  windowsHttpEndpoint: 'enabled',
  windowsInstanceMetadataTags: 'disabled',
  windowsIsDisableApiTermination: true,
  windowsIsDetailedMonitoring: true,

  // Bastion EC2
  bastionAmiId: 'ami-0940718254cbd517b',
  bastionInstanceType: 't3.small',
  bastionKeyName: 'template-key',
  bastionVolumeSize: 30,
  bastionVolumeType: 'gp3',
  bastionIops: 3000,
  bastionThroughput: 125,
  bastionHttpTokens: 'required',
  bastionHttpEndpoint: 'enabled',
  bastionInstanceMetadataTags: 'disabled',
  bastionIsDisableApiTermination: true,
  bastionIsDetailedMonitoring: true,
};
