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

  // ECR
  readonly ecrImageTagMutability: 'MUTABLE' | 'IMMUTABLE';
  readonly ecrEmptyOnDelete: boolean;
  readonly ecrMaxImageCount: number;

  // ECS
  readonly ecsCpu: string;
  readonly ecsMemory: string;
  readonly ecsDesiredCount: number;
  readonly bastionImageTag: string;
  readonly assignPublicIp: 'ENABLED' | 'DISABLED';

  // ECS Container Env
  readonly parentNakedDomain: string;
  readonly userCreationList: string;
  readonly keyName: string;
  readonly isDeleteAdminUser: boolean;

  // Deployment
  readonly circuitBreakerEnable: boolean;
  readonly circuitBreakerRollback: boolean;
}
