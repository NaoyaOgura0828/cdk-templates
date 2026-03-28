export type EnvType = 'dev' | 'prod';

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // Network
  readonly vpcCidrBlock: string;
  readonly subnetPublicCidrBlock1a: string;
  readonly subnetPublicCidrBlock1c: string;
  readonly subnetPrivateCidrBlock1a: string;
  readonly subnetPrivateCidrBlock1c: string;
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
  readonly assignPublicIp: 'ENABLED' | 'DISABLED';
  readonly ecsContainerPort: number;
  readonly ecsImageTag: string;

  // ALB
  readonly albIdleTimeout: number;
  readonly albHealthCheckPath: string;
  readonly albHealthCheckInterval: number;
  readonly albHealthyThreshold: number;
  readonly albUnhealthyThreshold: number;

  // ACM
  readonly acmCertificateArn?: string;
  readonly customDomain?: string;
}
