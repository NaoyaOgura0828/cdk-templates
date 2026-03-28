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
    subnetPublic1cName: `${p}-subnet-public-1c`,
    subnetPrivate1aName: `${p}-subnet-private-1a`,
    subnetPrivate1cName: `${p}-subnet-private-1c`,
    igwName: `${p}-igw`,
    routeTablePublicName: `${p}-routetable-public`,
    routeTablePrivate1aName: `${p}-routetable-private-1a`,
    routeTablePrivate1cName: `${p}-routetable-private-1c`,
    eipNatGateway1aName: `${p}-eip-natgateway-1a`,
    eipNatGateway1cName: `${p}-eip-natgateway-1c`,
    natGateway1aName: `${p}-natgateway-1a`,
    natGateway1cName: `${p}-natgateway-1c`,
    flowLogName: `${p}-vpc-flowlog`,
    flowLogGroupName: `/aws/vpc/${p}-vpc`,

    // IAM
    ecsTaskExecutionRoleName: `${p}-iam-role-ecs-task-execution`,
    ecsTaskExecutionPolicyName: `${p}-iam-policy-ecs-task-execution`,
    ecsTaskAppRoleName: `${p}-iam-role-ecs-task-app`,
    ecsTaskAppPolicyName: `${p}-iam-policy-ecs-task-app`,
    flowLogRoleName: `${p}-iam-role-vpc-flowlog`,
    flowLogPolicyName: `${p}-iam-policy-vpc-flowlog`,
    roleArn: (account: string, roleName: string) =>
      `arn:aws:iam::${account}:role/${roleName}`,

    // Security Group
    sgAlbName: `${p}-securitygroup-alb`,
    sgEcsName: `${p}-securitygroup-ecs`,

    // ECR
    appRepoName: `${p}-app`,

    // ALB
    albName: `${p}-alb`,
    targetGroupName: `${p}-tg`,
    listenerHttpName: `${p}-listener-http`,
    listenerHttpsName: `${p}-listener-https`,

    // ECS
    clusterName: `${p}-ecs-cluster`,
    taskFamilyApp: `${p}-ecs-taskdefinition-app`,
    serviceApp: `${p}-ecs-service-app`,
    appLogGroup: `/aws/ecs/${p}-ecs-task-app`,
    ecrRepoUri: (account: string, region: string, repoName: string) =>
      `${account}.dkr.ecr.${region}.amazonaws.com/${repoName}`,

    // ACM
    acmCertificateName: `${p}-acm-certificate`,
  };
}
