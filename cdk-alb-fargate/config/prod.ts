import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Network
  vpcCidrBlock: '10.0.0.0/16',
  subnetPublicCidrBlock1a: '10.0.1.0/24',
  subnetPublicCidrBlock1c: '10.0.2.0/24',
  subnetPrivateCidrBlock1a: '10.0.10.0/24',
  subnetPrivateCidrBlock1c: '10.0.20.0/24',
  isCreateNatGateway: true,
  isEnabledVpcFlowLog: true,

  // ECR
  ecrImageTagMutability: 'IMMUTABLE',
  ecrEmptyOnDelete: false,
  ecrMaxImageCount: 10,

  // ECS
  ecsCpu: '512',
  ecsMemory: '1024',
  ecsDesiredCount: 2,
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
  acmCertificateArn: 'arn:aws:acm:ap-northeast-1:PLACEHOLDER:certificate/xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
  customDomain: 'app.example.com',
};
