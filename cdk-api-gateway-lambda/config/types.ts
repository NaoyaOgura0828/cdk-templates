export type EnvType = 'dev' | 'prod';

export interface LambdaConfig {
  readonly functionName: string;
  readonly runtime: 'python3.12' | 'nodejs20.x';
  readonly handler: string;
  readonly memorySize: number;
  readonly timeout: number;
  readonly enableXRay: boolean;
  readonly reservedConcurrency?: number;
  readonly environmentVariables: Record<string, string>;
}

export interface ApiGatewayConfig {
  readonly stageName: string;
  readonly endpointType: 'REGIONAL' | 'EDGE';
  readonly throttleBurstLimit: number;
  readonly throttleRateLimit: number;
  readonly enableAccessLogging: boolean;
  readonly cognitoUserPoolArn?: string;
  readonly enableApiKey: boolean;
}

export interface WafConfig {
  readonly enableWaf: boolean;
  readonly rateLimitPerIp: number;
}

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // Lambda
  readonly lambda: LambdaConfig;

  // API Gateway
  readonly apiGateway: ApiGatewayConfig;

  // WAF
  readonly waf: WafConfig;
}
