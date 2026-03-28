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
    routeTablePublicName: `${p}-routetable-public`,
    routeTablePrivate1aName: `${p}-routetable-private-1a`,
    routeTablePrivate1dName: `${p}-routetable-private-1d`,

    // NAT Gateway
    eipNatGateway1aName: `${p}-eip-natgateway-1a`,
    eipNatGateway1dName: `${p}-eip-natgateway-1d`,
    natGateway1aName: `${p}-natgateway-1a`,
    natGateway1dName: `${p}-natgateway-1d`,

    // IAM
    iamRoleEc2BastionName: `${p}-iam-role-ec2-bastion`,
    iamRoleEc2WindowsName: `${p}-iam-role-ec2-windows`,
    iamInstanceProfileBastionName: `${p}-iam-instanceprofile-bastion`,
    iamInstanceProfileWindowsName: `${p}-iam-instanceprofile-windows`,
    iamRoleVpcFlowLogName: `${p}-iam-role-vpc-flowlog`,
    iamPolicyVpcFlowLogName: `${p}-iam-policy-vpc-flowlog`,

    // KMS
    kmsEbsDescription: `${p}-kms-ebs`,
    kmsEbsAliasName: `alias/${p}-kms-ebs`,

    // Security Groups
    sgBastionName: `${p}-securitygroup-ec2-bastion`,
    sgWindowsName: `${p}-securitygroup-ec2-windows`,
    sgAlbName: `${p}-securitygroup-alb`,

    // ALB
    albName: `${p}-alb`,
    tgName: `${p}-tg`,

    // Launch Template
    launchTemplateWindowsName: `${p}-launchtemplate-windows`,
    launchTemplateBastionName: `${p}-launchtemplate-bastion`,

    // ASG
    asgName: `${p}-asg`,

    // EC2
    ec2WindowsName: `${p}-ec2-windows`,
    ec2BastionName: `${p}-ec2-bastion`,
    eipBastionName: `${p}-eip-bastion`,

    // FlowLog
    vpcFlowLogName: `${p}-vpc-flowlog`,
    vpcFlowLogLogGroupName: `/aws/vpc/${p}-vpc`,

    // ARN helpers
    iamInstanceProfileArn: (account: string, profileName: string) =>
      `arn:aws:iam::${account}:instance-profile/${profileName}`,
    kmsAliasArn: (region: string, account: string) =>
      `arn:aws:kms:${region}:${account}:alias/${p}-kms-ebs`,
  };
}
