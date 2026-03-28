import { EnvType } from './types';

const SYS = 'template';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,
    vpcName: `${p}-vpc`,
    publicSubnet1aName: `${p}-subnet-public-1a`,
    publicSubnet1dName: `${p}-subnet-public-1d`,
    privateSubnet1aName: `${p}-subnet-private-1a`,
    privateSubnet1dName: `${p}-subnet-private-1d`,
    igwName: `${p}-igw`,
    natGwName: `${p}-natgw`,
    eipNatName: `${p}-eip-nat`,
    publicRouteTable1aName: `${p}-routetable-public-1a`,
    publicRouteTable1dName: `${p}-routetable-public-1d`,
    privateRouteTable1aName: `${p}-routetable-private-1a`,
    privateRouteTable1dName: `${p}-routetable-private-1d`,
    flowLogRoleName: `${p}-iam-role-vpc-flowlog`,
    flowLogPolicyName: `${p}-iam-policy-vpc-flowlog`,
    flowLogGroupName: `/aws/vpc/${p}-flowlog`,
    sgVpcEndpointName: `${p}-securitygroup-vpc-endpoint`,
    vpcEndpointName: (service: string) => `${p}-vpce-${service}`,
  };
}
