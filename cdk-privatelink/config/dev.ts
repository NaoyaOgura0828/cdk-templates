import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  // Network
  network: {
    vpcCidrBlock: '10.0.0.0/16',
    publicSubnet1aCidr: '10.0.1.0/24',
    publicSubnet1dCidr: '10.0.2.0/24',
    privateSubnet1aCidr: '10.0.10.0/24',
    privateSubnet1dCidr: '10.0.20.0/24',
    isCreateNatGateway: false,
    isEnabledVpcFlowLog: true,
  },

  // Gateway Endpoints
  gatewayEndpoints: {
    enableS3Endpoint: true,
    enableDynamoDbEndpoint: true,
  },

  // Interface Endpoints
  interfaceEndpoints: {
    enableEcrApi: true,
    enableEcrDkr: true,
    enableCloudWatchLogs: true,
    enableSecretsManager: true,
    enableSsm: true,
    enableSsmMessages: true,
    enableEc2Messages: true,
    enableSts: true,
    enableKms: true,
    enableEcs: true,
    enableEcsAgent: true,
    enableEcsTelemetry: true,
  },
};
