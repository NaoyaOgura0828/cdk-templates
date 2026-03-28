import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Network
  vpcCidrBlock: '10.0.0.0/16',
  subnetPublicCidrBlock1a: '10.0.1.0/24',
  subnetPublicCidrBlock1c: '10.0.2.0/24',
  subnetPrivateCidrBlock1a: '10.0.10.0/24',
  subnetPrivateCidrBlock1c: '10.0.20.0/24',
  isCreateNatGateway: false,
  isEnabledVpcFlowLog: true,

  // ECR
  ecrImageTagMutability: 'MUTABLE',
  ecrEmptyOnDelete: true,
  ecrMaxImageCount: 5,

  // ECS
  ecsCpu: '256',
  ecsMemory: '512',
  ecsDesiredCount: 1,
  assignPublicIp: 'DISABLED',
  ecsContainerPort: 80,
  ecsImageTag: 'latest',

  // ALB
  albIdleTimeout: 60,
  albHealthCheckPath: '/',
  albHealthCheckInterval: 30,
  albHealthyThreshold: 3,
  albUnhealthyThreshold: 3,

  // ACM
  acmCertificateArn: undefined,
  customDomain: undefined,
};
