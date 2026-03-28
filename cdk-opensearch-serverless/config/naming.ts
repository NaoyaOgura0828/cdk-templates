import { EnvType } from './types';

const SYS = 'template';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,

    // Network
    vpcName: `${p}-vpc`,
    subnetPublic1aName: `${p}-subnet-public-1a`,
    subnetPublic1dName: `${p}-subnet-public-1d`,
    subnetPrivate1aName: `${p}-subnet-private-1a`,
    subnetPrivate1dName: `${p}-subnet-private-1d`,
    igwName: `${p}-igw`,
    routeTablePublicName: `${p}-routetable-public`,
    routeTablePrivate1aName: `${p}-routetable-private-1a`,
    routeTablePrivate1dName: `${p}-routetable-private-1d`,
    eipNatGateway1aName: `${p}-eip-natgateway-1a`,
    eipNatGateway1dName: `${p}-eip-natgateway-1d`,
    natGateway1aName: `${p}-natgateway-1a`,
    natGateway1dName: `${p}-natgateway-1d`,

    // IAM
    flowLogRoleName: `${p}-iam-role-vpc-flowlog`,
    flowLogPolicyName: `${p}-iam-policy-vpc-flowlog`,
    opensearchDataAccessRoleName: `${p}-iam-role-opensearch-data-access`,
    opensearchDataAccessPolicyName: `${p}-iam-policy-opensearch-data-access`,

    // VPC FlowLog
    flowLogName: `${p}-vpc-flowlog`,
    flowLogLogGroupName: `/aws/vpc/${p}-vpc`,

    // Security Group
    sgOpenSearchName: `${p}-securitygroup-opensearch-serverless`,

    // OpenSearch Serverless
    encryptionPolicyName: `${p}-opensearch-encryption`,
    networkPolicyName: `${p}-opensearch-network`,
    dataAccessPolicyName: `${p}-opensearch-data-access`,
    vpcEndpointName: `${p}-opensearch-vpce`,
  };
}
