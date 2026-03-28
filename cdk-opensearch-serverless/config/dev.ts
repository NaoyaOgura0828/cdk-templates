import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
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

  // OpenSearch Serverless
  collectionName: 'dev-collection',
  collectionType: 'VECTORSEARCH',
  standbyReplicas: 'DISABLED',

  // Security
  useCustomKmsKey: false,
  enableVpcAccess: true,
  dataAccessPrincipalArns: ['arn:aws:iam::PLACEHOLDER:role/template-dev-iam-role-opensearch-data-access'],
};
