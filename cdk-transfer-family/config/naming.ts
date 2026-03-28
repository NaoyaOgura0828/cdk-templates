import { EnvType } from './types';

const SYS = 'tf';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,

    // Network
    vpcName: `${p}-vpc`,
    publicSubnet1Name: `${p}-subnet-public-1a`,
    publicSubnet2Name: `${p}-subnet-public-1c`,
    privateSubnet1Name: `${p}-subnet-private-1a`,
    privateSubnet2Name: `${p}-subnet-private-1c`,
    igwName: `${p}-igw`,
    natGwName: `${p}-natgw`,
    eipName: `${p}-eip-natgw`,
    publicRouteTableName: `${p}-routetable-public`,
    privateRouteTableName: `${p}-routetable-private`,
    flowLogName: `${p}-vpc-flowlog`,
    flowLogGroupName: `/aws/vpc/${p}-flowlog`,

    // IAM
    transferServiceRoleName: `${p}-iam-role-transfer-service`,
    transferUserRoleName: `${p}-iam-role-transfer-user`,
    transferLoggingRoleName: `${p}-iam-role-transfer-logging`,
    flowLogDeliveryRoleName: `${p}-iam-role-flowlog-delivery`,

    // Security Group
    sftpSgName: `${p}-securitygroup-sftp`,

    // S3
    sftpBucketName: (account: string, suffix: string) =>
      `${p}-s3-sftp-${suffix}-${account}`,

    // Transfer Family
    transferServerName: `${p}-transfer-server`,
    transferUserName: (userName: string) => `${p}-transfer-user-${userName}`,
    transferEipName: `${p}-eip-transfer`,

    // Route53
    sftpRecordName: (domainName: string) => domainName,

    // ARN helpers
    roleArn: (account: string, roleName: string) =>
      `arn:aws:iam::${account}:role/${roleName}`,
  };
}
