export type EnvType = 'dev' | 'prod';

export interface NetworkConfig {
  readonly vpcCidr: string;
  readonly publicSubnetCidrs: [string, string];
  readonly privateSubnetCidrs: [string, string];
  readonly isCreateNatGateway: boolean;
  readonly isEnabledVpcFlowLog: boolean;
}

export interface S3Config {
  readonly bucketSuffix: string;
  readonly enableVersioning: boolean;
  readonly lifecycleTransitionDays?: number;
  readonly lifecycleExpirationDays?: number;
}

export interface TransferConfig {
  readonly endpointType: 'VPC' | 'PUBLIC';
  readonly securityPolicy: string;
  readonly protocols: string[];
}

export interface UserConfig {
  readonly userName: string;
  readonly sshPublicKey: string;
  readonly homeDirectory: string;
}

export interface Route53Config {
  readonly enableCustomDomain: boolean;
  readonly hostedZoneName?: string;
  readonly domainName?: string;
}

export interface SecurityConfig {
  readonly allowedCidr: string;
}

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // Network
  readonly network: NetworkConfig;

  // S3
  readonly s3: S3Config;

  // Transfer Family
  readonly transfer: TransferConfig;

  // User
  readonly user: UserConfig;

  // Route53
  readonly route53: Route53Config;

  // Security
  readonly security: SecurityConfig;
}
