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

  // OpenSearch Serverless
  collectionName: 'prod-collection',
  collectionType: 'VECTORSEARCH',
  standbyReplicas: 'ENABLED',

  // Security
  useCustomKmsKey: true,
  enableVpcAccess: true,
  dataAccessPrincipalArns: ['arn:aws:iam::PLACEHOLDER:role/template-prod-iam-role-opensearch-data-access'],
};
