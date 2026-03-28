export type EnvType = 'dev' | 'prod';

export type CollectionType = 'SEARCH' | 'TIMESERIES' | 'VECTORSEARCH';

export type StandbyReplicas = 'ENABLED' | 'DISABLED';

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

  // OpenSearch Serverless
  readonly collectionName: string;
  readonly collectionType: CollectionType;
  readonly standbyReplicas: StandbyReplicas;

  // Security
  readonly useCustomKmsKey: boolean;
  readonly enableVpcAccess: boolean;
  readonly dataAccessPrincipalArns: string[];
}
