import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Network
  network: {
    vpcCidr: '10.0.0.0/16',
    publicSubnetCidrs: ['10.0.1.0/24', '10.0.2.0/24'],
    privateSubnetCidrs: ['10.0.11.0/24', '10.0.12.0/24'],
    isCreateNatGateway: false,
    isEnabledVpcFlowLog: true,
  },

  // S3
  s3: {
    bucketSuffix: 'storage',
    enableVersioning: true,
    lifecycleTransitionDays: 90,
    lifecycleExpirationDays: 365,
  },

  // Transfer Family
  transfer: {
    endpointType: 'VPC',
    securityPolicy: 'TransferSecurityPolicy-2024-01',
    protocols: ['SFTP'],
  },

  // User
  user: {
    userName: 'sftpuser',
    sshPublicKey: 'ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABgQC... placeholder-key',
    homeDirectory: '/sftpuser',
  },

  // Route53
  route53: {
    enableCustomDomain: false,
  },

  // Security
  security: {
    allowedCidr: '0.0.0.0/0',
  },
};
