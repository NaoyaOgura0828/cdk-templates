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

  // ECR
  ecrImageTagMutability: 'IMMUTABLE',
  ecrEmptyOnDelete: false,
  ecrMaxImageCount: 5,

  // ECS
  ecsCpu: '512',
  ecsMemory: '1024',
  ecsDesiredCount: 1,
  bastionImageTag: 'latest',
  assignPublicIp: 'ENABLED',

  // ECS Container Env
  parentNakedDomain: 'ogura-linux.dev',
  userCreationList: 'user1, user2, user3',
  keyName: 'template-key',
  isDeleteAdminUser: false,

  // Deployment
  circuitBreakerEnable: true,
  circuitBreakerRollback: true,
};
