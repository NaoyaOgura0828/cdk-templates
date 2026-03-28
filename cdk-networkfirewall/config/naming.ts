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

    // Internet Gateway
    igwName: `${p}-igw`,

    // Route Tables
    routeTableIgwName: `${p}-routetable-igw`,
    routeTablePublic1aName: `${p}-routetable-public-1a`,
    routeTablePublic1dName: `${p}-routetable-public-1d`,
    routeTablePrivate1aName: `${p}-routetable-private-1a`,
    routeTablePrivate1dName: `${p}-routetable-private-1d`,

    // NAT Gateway
    eipNatGateway1aName: `${p}-eip-natgateway-1a`,
    eipNatGateway1dName: `${p}-eip-natgateway-1d`,
    natGateway1aName: `${p}-natgateway-1a`,
    natGateway1dName: `${p}-natgateway-1d`,

    // VPC FlowLog
    flowLogName: `${p}-vpc-flowlog`,
    flowLogRoleName: `${p}-iam-role-vpc-flowlog`,
    flowLogPolicyName: `${p}-iam-policy-vpc-flowlog`,
    flowLogLogGroupName: `/aws/vpc/${p}-vpc`,

    // Network Firewall
    firewallName: `${p}-networkfirewall-firewall`,
    firewallPolicyName: `${p}-networkfirewall-firewallpolicy`,
    firewallAlertLogGroupName: `/aws/networkfirewall/${p}-networkfirewall-firewall-alert`,
  };
}
