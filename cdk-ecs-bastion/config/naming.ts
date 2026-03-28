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
    flowLogName: `${p}-vpc-flowlog`,
    flowLogGroupName: `/aws/vpc/${p}-vpc`,

    // IAM
    ecsTaskExecutionRoleName: `${p}-iam-role-ecs-task-execution`,
    ecsTaskExecutionPolicyName: `${p}-iam-policy-ecs-task-execution`,
    ecsTaskBastionRoleName: `${p}-iam-role-ecs-task-bastion`,
    ecsTaskBastionPolicyName: `${p}-iam-policy-ecs-task-bastion`,
    flowLogRoleName: `${p}-iam-role-vpc-flowlog`,
    flowLogPolicyName: `${p}-iam-policy-vpc-flowlog`,
    roleArn: (account: string, roleName: string) =>
      `arn:aws:iam::${account}:role/${roleName}`,

    // Security Group
    sgEcsBastionName: `${p}-securitygroup-ecs-bastion`,

    // ECR
    bastionRepoName: 'bastion',

    // ECS
    clusterName: `${p}-ecs-cluster`,
    taskFamilyBastion: `${p}-ecs-taskdefinition-bastion`,
    serviceBastion: `${p}-ecs-service-bastion`,
    bastionLogGroup: `/aws/ecs/${p}-ecs-task-bastion`,
    ecrRepoUri: (account: string, region: string, repoName: string) =>
      `${account}.dkr.ecr.${region}.amazonaws.com/${repoName}`,
  };
}
