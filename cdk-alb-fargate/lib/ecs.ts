import * as cdk from 'aws-cdk-lib';
import * as ecs from 'aws-cdk-lib/aws-ecs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';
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

    // Lookup network, security group, IAM roles, ECR, ALB target group by physical name
    const vpc = ec2.Vpc.fromLookup(this, 'VpcLookup', {
      tags: { Name: n.vpcName },
    });
    const privateSubnetIds = vpc.privateSubnets.map((s) => s.subnetId);

    const sgId = ec2.SecurityGroup.fromLookupByName(this, 'SgLookup',
      n.sgEcsName, vpc,
    ).securityGroupId;

    const executionRoleArn = n.roleArn(this.account, n.ecsTaskExecutionRoleName);
    const taskRoleArn = n.roleArn(this.account, n.ecsTaskAppRoleName);
    const imageUri = `${n.ecrRepoUri(this.account, config.region, n.appRepoName)}:${config.ecsImageTag}`;

    // Lookup Target Group by name
    const targetGroupArn = `arn:aws:elasticloadbalancing:${config.region}:${this.account}:targetgroup/${n.targetGroupName}`;

    // Task Definition
    const taskDef = new ecs.CfnTaskDefinition(this, 'AppTaskDef', {
      family: n.taskFamilyApp,
      requiresCompatibilities: ['FARGATE'],
      runtimePlatform: { cpuArchitecture: 'X86_64', operatingSystemFamily: 'LINUX' },
      networkMode: 'awsvpc',
      cpu: config.ecsCpu,
      memory: config.ecsMemory,
      taskRoleArn,
      executionRoleArn,
      containerDefinitions: [{
        name: 'app',
        image: imageUri,
        essential: true,
        portMappings: [{
          containerPort: config.ecsContainerPort,
          protocol: 'tcp',
          name: 'app',
        }],
        readonlyRootFilesystem: false,
        environment: [
          { name: 'ENV_TYPE', value: config.envType },
        ],
        logConfiguration: {
          logDriver: 'awslogs',
          options: {
            'awslogs-group': n.appLogGroup,
            'awslogs-region': config.region,
            'awslogs-stream-prefix': 'app',
            'awslogs-create-group': 'true',
          },
        },
      }],
      tags: [
        { key: 'Name', value: n.taskFamilyApp },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // ECS Service
    new ecs.CfnService(this, 'AppService', {
      cluster: cluster.attrArn,
      capacityProviderStrategy: [{ capacityProvider: 'FARGATE', base: 0, weight: 1 }],
      platformVersion: 'LATEST',
      taskDefinition: taskDef.ref,
      serviceName: n.serviceApp,
      desiredCount: config.ecsDesiredCount,
      deploymentController: { type: 'ECS' },
      deploymentConfiguration: {
        minimumHealthyPercent: 100,
        maximumPercent: 200,
        deploymentCircuitBreaker: { enable: true, rollback: true },
      },
      networkConfiguration: {
        awsvpcConfiguration: {
          subnets: privateSubnetIds,
          securityGroups: [sgId],
          assignPublicIp: config.assignPublicIp,
        },
      },
      loadBalancers: [{
        containerName: 'app',
        containerPort: config.ecsContainerPort,
        targetGroupArn,
      }],
      tags: [
        { key: 'Name', value: n.serviceApp },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
