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

  // Network Firewall
  readonly isDeleteProtection: boolean;
  readonly isSubnetChangeProtection: boolean;
  readonly isPolicyChangeProtection: boolean;

  // CloudWatch Logs
  readonly logRetentionInDays?: number;
}
