export type EnvType = 'dev' | 'prod';

export interface NetworkConfig {
  readonly vpcCidrBlock: string;
  readonly publicSubnet1aCidr: string;
  readonly publicSubnet1dCidr: string;
  readonly privateSubnet1aCidr: string;
  readonly privateSubnet1dCidr: string;
  readonly isCreateNatGateway: boolean;
  readonly isEnabledVpcFlowLog: boolean;
}

export interface GatewayEndpointConfig {
  readonly enableS3Endpoint: boolean;
  readonly enableDynamoDbEndpoint: boolean;
}

export interface InterfaceEndpointConfig {
  readonly enableEcrApi: boolean;
  readonly enableEcrDkr: boolean;
  readonly enableCloudWatchLogs: boolean;
  readonly enableSecretsManager: boolean;
  readonly enableSsm: boolean;
  readonly enableSsmMessages: boolean;
  readonly enableEc2Messages: boolean;
  readonly enableSts: boolean;
  readonly enableKms: boolean;
  readonly enableEcs: boolean;
  readonly enableEcsAgent: boolean;
  readonly enableEcsTelemetry: boolean;
}

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // Network
  readonly network: NetworkConfig;

  // Gateway Endpoints
  readonly gatewayEndpoints: GatewayEndpointConfig;

  // Interface Endpoints
  readonly interfaceEndpoints: InterfaceEndpointConfig;
}
