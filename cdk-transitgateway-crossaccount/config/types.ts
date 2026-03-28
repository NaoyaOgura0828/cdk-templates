export type EnvType = 'dev' | 'prod';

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

  // Transit Gateway
  readonly amazonSideAsn: number;
  readonly isDnsSupport: 'enable' | 'disable';
  readonly isVpnEcmpSupport: 'enable' | 'disable';
  readonly isDefaultRouteTableAssociation: 'enable' | 'disable';
  readonly isDefaultRouteTablePropagation: 'enable' | 'disable';
  readonly isMulticastSupport: 'enable' | 'disable';
  readonly isAutoAcceptSharedAttachments: 'enable' | 'disable';
  readonly transitGatewayCidrBlock?: string;

  // Transit Gateway Attachment
  readonly attachmentDnsSupport: 'enable' | 'disable';
  readonly attachmentIpv6Support: 'enable' | 'disable';
  readonly attachmentApplianceModeSupport: 'enable' | 'disable';
  readonly transitGatewayId?: string;

  // Route
  readonly destinationCidrBlock: string;
  readonly destinationAttachmentId?: string;

  // Resource Access Manager
  readonly isAllowExternalPrincipals: boolean;
  readonly destinationAccountId: string;
}
