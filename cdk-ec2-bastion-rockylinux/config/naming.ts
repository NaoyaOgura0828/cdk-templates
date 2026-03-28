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

    // VPC FlowLog
    vpcFlowLogName: `${p}-vpc-flowlog`,
    vpcFlowLogGroupName: `/aws/vpc/${p}-vpc`,

    // IAM
    iamRoleEc2BastionName: `${p}-iam-role-ec2-bastion`,
    iamInstanceProfileBastionName: `${p}-iam-instanceprofile-bastion`,
    iamRoleVpcFlowLogName: `${p}-iam-role-vpc-flowlog`,
    iamPolicyVpcFlowLogName: `${p}-iam-policy-vpc-flowlog`,

    // KMS
    kmsEbsDescription: `${p}-kms-ebs`,
    kmsEbsAliasName: `alias/${p}-kms-ebs`,

    // Security Group
    securityGroupEc2BastionName: `${p}-securitygroup-ec2-bastion`,

    // EC2 Bastion
    launchTemplateBastionName: `${p}-launchtemplate-bastion`,
    ec2BastionName: `${p}-ec2-bastion`,
    eipBastionName: `${p}-eip-bastion`,
    cloudInitLogGroupName: `/aws/ec2/${p}-ec2-bastion/cloud-init-output`,
  };
}
