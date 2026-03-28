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

    // FlowLog
    vpcFlowLogName: `${p}-vpc-flowlog`,
    flowLogGroupName: `/aws/vpc/${p}-vpc`,

    // IAM Roles
    eksClusterRoleName: `${p}-iam-role-eks-cluster`,
    eksFargateProfileRoleName: `${p}-iam-role-eks-fargateprofile`,
    vpcFlowLogRoleName: `${p}-iam-role-vpc-flowlog`,
    vpcFlowLogPolicyName: `${p}-iam-policy-vpc-flowlog`,

    // KMS
    kmsEksAlias: `alias/${p}-kms-eks`,
    kmsEksName: `${p}-kms-eks`,

    // EKS
    eksClusterName: `${p}-eks-cluster`,
    eksFargateProfileName: `${p}-eks-fargateprofile`,
    eksAddonPodIdentityAgentName: `${p}-eks-addon-amazonekspodidentityagent`,
    eksAddonVpcCniName: `${p}-eks-addon-amazonvpccni`,
    eksAddonCoreDnsName: `${p}-eks-addon-coredns`,
    eksAddonKubeProxyName: `${p}-eks-addon-kubeproxy`,

    // Export names (for Fn.importValue cross-stack references)
    exportVpcId: `${p}-vpc-id`,
    exportSubnetPublic1aId: `${p}-subnet-public-1a-id`,
    exportSubnetPublic1dId: `${p}-subnet-public-1d-id`,
    exportSubnetPrivate1aId: `${p}-subnet-private-1a-id`,
    exportSubnetPrivate1dId: `${p}-subnet-private-1d-id`,

    // ARN helpers
    roleArn: (account: string, roleName: string) =>
      `arn:aws:iam::${account}:role/${roleName}`,
    kmsAliasArn: (region: string, account: string) =>
      `arn:aws:kms:${region}:${account}:${`alias/${p}-kms-eks`}`,
  };
}
