import { EnvType } from './types';

const SYS = 'template';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,
    // VPC
    vpcName: `${p}-vpc`,
    // Subnets
    subnetPublic1aName: `${p}-subnet-public-1a`,
    subnetPublic1dName: `${p}-subnet-public-1d`,
    subnetPrivate1aName: `${p}-subnet-private-1a`,
    subnetPrivate1dName: `${p}-subnet-private-1d`,
    // IGW
    igwName: `${p}-igw`,
    // Route Tables
    routeTablePublicName: `${p}-routetable-public`,
    routeTablePrivate1aName: `${p}-routetable-private-1a`,
    routeTablePrivate1dName: `${p}-routetable-private-1d`,
    // NAT Gateway
    eipNatGateway1aName: `${p}-eip-natgateway-1a`,
    eipNatGateway1dName: `${p}-eip-natgateway-1d`,
    natGateway1aName: `${p}-natgateway-1a`,
    natGateway1dName: `${p}-natgateway-1d`,
    // IAM
    iamRoleVpcFlowLogName: `${p}-iam-role-vpc-flowlog`,
    iamPolicyVpcFlowLogName: `${p}-iam-policy-vpc-flowlog`,
    // FlowLog
    vpcFlowLogName: `${p}-vpc-flowlog`,
    vpcFlowLogGroupName: `/aws/vpc/${p}-vpc`,
    // Transit Gateway
    transitGatewayName: `${p}-transitgateway`,
    transitGatewayAttachmentVpcName: `${p}-transitgateway-attachment-vpc`,
    transitGatewayRouteTableName: `${p}-transitgateway-routetable`,
    // Resource Access Manager
    ramResourceShareName: `${p}-resourceaccessmanager-resourceshare-transitgateway`,
    // Lookup helpers
    roleArn: (account: string, roleName: string) =>
      `arn:aws:iam::${account}:role/${roleName}`,
  };
}
