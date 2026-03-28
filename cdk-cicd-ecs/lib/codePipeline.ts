import * as cdk from 'aws-cdk-lib';
import * as codepipeline from 'aws-cdk-lib/aws-codepipeline';
import * as codedeploy from 'aws-cdk-lib/aws-codedeploy';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface CodePipelineStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class CodePipelineStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: CodePipelineStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);
    const pipelineRoleArn = n.roleArn(this.account, n.codePipelineRoleName);
    const codeDeployRoleArn = n.roleArn(this.account, n.codeDeployRoleName);

    // CodeDeploy Application
    const codeDeployApp = new codedeploy.CfnApplication(this, 'CodeDeployApp', {
      applicationName: n.codeDeployAppName,
      computePlatform: 'ECS',
      tags: [
        { key: 'Name', value: n.codeDeployAppName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // CodeDeploy Deployment Group
    const deploymentGroup = new codedeploy.CfnDeploymentGroup(this, 'DeploymentGroup', {
      applicationName: n.codeDeployAppName,
      deploymentGroupName: n.codeDeployGroupName,
      serviceRoleArn: codeDeployRoleArn,
      deploymentConfigName: config.codeDeployDeploymentConfigName,
      deploymentStyle: {
        deploymentType: 'BLUE_GREEN',
        deploymentOption: 'WITH_TRAFFIC_CONTROL',
      },
      blueGreenDeploymentConfiguration: {
        terminateBlueInstancesOnDeploymentSuccess: {
          action: 'TERMINATE',
          terminationWaitTimeInMinutes: config.codeDeployTerminationWaitTimeInMinutes,
        },
        deploymentReadyOption: {
          actionOnTimeout: 'CONTINUE_DEPLOYMENT',
        },
      },
      ecsServices: [
        {
          clusterName: config.ecsClusterName,
          serviceName: config.ecsServiceName,
        },
      ],
      loadBalancerInfo: {
        targetGroupPairInfoList: [
          {
            targetGroups: [
              { name: config.albTargetGroup1Name },
              { name: config.albTargetGroup2Name },
            ],
            prodTrafficRoute: {
              listenerArns: [config.albListenerArn],
            },
            testTrafficRoute: {
              listenerArns: [config.albTestListenerArn],
            },
          },
        ],
      },
      autoRollbackConfiguration: {
        enabled: true,
        events: ['DEPLOYMENT_FAILURE'],
      },
      tags: [
        { key: 'Name', value: n.codeDeployGroupName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
    deploymentGroup.addDependency(codeDeployApp);

    // CodePipeline
    new codepipeline.CfnPipeline(this, 'Pipeline', {
      name: n.codePipelineName,
      pipelineType: 'V2',
      executionMode: 'QUEUED',
      roleArn: pipelineRoleArn,
      artifactStore: {
        type: 'S3',
        location: n.artifactBucketName(config.account),
      },
      stages: [
        {
          name: 'Source',
          actions: [
            {
              name: 'GitHub',
              actionTypeId: {
                category: 'Source',
                owner: 'AWS',
                provider: 'CodeStarSourceConnection',
                version: '1',
              },
              configuration: {
                ConnectionArn: config.gitHubConnectionArn,
                FullRepositoryId: config.gitHubFullRepositoryId,
                BranchName: config.gitHubBranchName,
                DetectChanges: 'true',
              },
              outputArtifacts: [{ name: 'SourceOutput' }],
              runOrder: 1,
            },
          ],
        },
        {
          name: 'Build',
          actions: [
            {
              name: 'ImagePush',
              actionTypeId: {
                category: 'Build',
                owner: 'AWS',
                provider: 'CodeBuild',
                version: '1',
              },
              configuration: {
                ProjectName: n.imagePushProjectName,
              },
              inputArtifacts: [{ name: 'SourceOutput' }],
              outputArtifacts: [{ name: 'BuildOutput' }],
              runOrder: 1,
            },
          ],
        },
        {
          name: 'Deploy',
          actions: [
            {
              name: 'BlueGreenDeploy',
              actionTypeId: {
                category: 'Deploy',
                owner: 'AWS',
                provider: 'CodeDeployToECS',
                version: '1',
              },
              configuration: {
                ApplicationName: n.codeDeployAppName,
                DeploymentGroupName: n.codeDeployGroupName,
                TaskDefinitionTemplateArtifact: 'SourceOutput',
                TaskDefinitionTemplatePath: 'taskdef.json',
                AppSpecTemplateArtifact: 'SourceOutput',
                AppSpecTemplatePath: 'appspec.yaml',
                Image1ArtifactName: 'BuildOutput',
                Image1ContainerName: 'IMAGE1_NAME',
              },
              inputArtifacts: [
                { name: 'SourceOutput' },
                { name: 'BuildOutput' },
              ],
              runOrder: 1,
            },
          ],
        },
      ],
      tags: [
        { key: 'Name', value: n.codePipelineName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
