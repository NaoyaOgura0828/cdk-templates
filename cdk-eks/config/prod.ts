import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Network
  vpcCidrBlock: '10.0.0.0/16',
  subnetPublicCidrBlock1a: '10.0.0.0/24',
  subnetPublicCidrBlock1d: '10.0.1.0/24',
  subnetPrivateCidrBlock1a: '10.0.2.0/24',
  subnetPrivateCidrBlock1d: '10.0.3.0/24',
  isCreateNatGateway: true,
  isEnabledVpcFlowLog: true,

  // EKS
  kubernetesVersion: '1.32',
  isEndpointPublicAccess: false,
  isEndpointPrivateAccess: true,

  // EKS Addons
  podIdentityAgentVersion: 'v1.3.5-eksbuild.2',
  vpcCniVersion: 'v1.19.2-eksbuild.5',
  corednsVersion: 'v1.11.4-eksbuild.2',
  kubeProxyVersion: 'v1.32.0-eksbuild.2',

  // Fargate
  customNamespace: 'app',
};
