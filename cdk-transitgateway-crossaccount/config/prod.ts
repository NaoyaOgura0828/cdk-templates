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
  isCreateNatGateway: false,
  isEnabledVpcFlowLog: true,

  // Transit Gateway
  amazonSideAsn: 64512,
  isDnsSupport: 'enable',
  isVpnEcmpSupport: 'enable',
  isDefaultRouteTableAssociation: 'disable',
  isDefaultRouteTablePropagation: 'disable',
  isMulticastSupport: 'disable',
  isAutoAcceptSharedAttachments: 'enable',

  // Transit Gateway Attachment
  attachmentDnsSupport: 'enable',
  attachmentIpv6Support: 'disable',
  attachmentApplianceModeSupport: 'disable',

  // Route
  destinationCidrBlock: '20.0.0.0/16',

  // Resource Access Manager
  isAllowExternalPrincipals: true,
  destinationAccountId: 'PLACEHOLDER',
};
