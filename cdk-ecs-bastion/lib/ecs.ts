import * as cdk from 'aws-cdk-lib';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface EcsStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class EcsStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: EcsStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // ECS Cluster
    const cluster = new ecs.CfnCluster(this, 'EcsCluster', {
      clusterName: n.clusterName,
      capacityProviders: ['FARGATE'],
      clusterSettings: [{ name: 'containerInsights', value: 'enabled' }],
      tags: [
        { key: 'Name', value: n.clusterName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Lookup network and security group by physical name
    const vpc = ec2.Vpc.fromLookup(this, 'VpcLookup', {
      tags: { Name: n.vpcName },
    });
    const subnetIds = vpc.publicSubnets.map((s) => s.subnetId);

    const sgId = ec2.SecurityGroup.fromLookupByName(this, 'SgLookup',
      n.sgEcsBastionName, vpc,
    ).securityGroupId;

    // IAM Role ARNs by physical name
    const executionRoleArn = n.roleArn(this.account, n.ecsTaskExecutionRoleName);
    const taskRoleArn = n.roleArn(this.account, n.ecsTaskBastionRoleName);

    // ECR image URI
    const imageUri = `${n.ecrRepoUri(this.account, config.region, n.bastionRepoName)}:${config.bastionImageTag}`;

    // Task Definition
    const taskDef = new ecs.CfnTaskDefinition(this, 'BastionTaskDef', {
      family: n.taskFamilyBastion,
      requiresCompatibilities: ['FARGATE'],
      runtimePlatform: { cpuArchitecture: 'X86_64', operatingSystemFamily: 'LINUX' },
      networkMode: 'awsvpc',
      cpu: config.ecsCpu,
      memory: config.ecsMemory,
      taskRoleArn,
      executionRoleArn,
      containerDefinitions: [{
        name: 'bastion',
        image: imageUri,
        essential: true,
        portMappings: [{
          containerPort: 22,
          protocol: 'tcp',
          name: 'bastion',
        }],
        readonlyRootFilesystem: false,
        environment: [
          { name: 'SYSTEM_NAME', value: n.sys },
          { name: 'ENV_TYPE', value: config.envType },
          { name: 'PARENT_NAKED_DOMAIN', value: config.parentNakedDomain },
          { name: 'CREATE_USER_LIST', value: config.userCreationList },
          { name: 'KEY_PAIR_NAME', value: config.keyName },
          { name: 'IS_DELETE_ADMIN_USER', value: String(config.isDeleteAdminUser) },
        ],
        logConfiguration: {
          logDriver: 'awslogs',
          options: {
            'awslogs-group': n.bastionLogGroup,
            'awslogs-region': config.region,
            'awslogs-stream-prefix': 'bastion',
            'awslogs-create-group': 'true',
          },
        },
      }],
      tags: [
        { key: 'Name', value: n.taskFamilyBastion },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // ECS Service
    new ecs.CfnService(this, 'BastionService', {
      cluster: cluster.attrArn,
      capacityProviderStrategy: [{ capacityProvider: 'FARGATE', base: 0, weight: 1 }],
      platformVersion: 'LATEST',
      taskDefinition: taskDef.ref,
      serviceName: n.serviceBastion,
      desiredCount: config.ecsDesiredCount,
      deploymentController: { type: 'ECS' },
      deploymentConfiguration: {
        minimumHealthyPercent: 100,
        maximumPercent: 200,
        deploymentCircuitBreaker: {
          enable: config.circuitBreakerEnable,
          rollback: config.circuitBreakerRollback,
        },
      },
      networkConfiguration: {
        awsvpcConfiguration: {
          subnets: subnetIds,
          securityGroups: [sgId],
          assignPublicIp: config.assignPublicIp,
        },
      },
      tags: [
        { key: 'Name', value: n.serviceBastion },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
