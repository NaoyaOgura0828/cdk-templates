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

  // EKS
  readonly kubernetesVersion: string;
  readonly isEndpointPublicAccess: boolean;
  readonly isEndpointPrivateAccess: boolean;

  // EKS Addons
  readonly podIdentityAgentVersion: string;
  readonly vpcCniVersion: string;
  readonly corednsVersion: string;
  readonly kubeProxyVersion: string;

  // Fargate
  readonly customNamespace: string;
}
