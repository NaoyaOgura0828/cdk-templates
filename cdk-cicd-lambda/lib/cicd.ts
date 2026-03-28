import * as cdk from 'aws-cdk-lib';
import * as codebuild from 'aws-cdk-lib/aws-codebuild';
import * as codepipeline from 'aws-cdk-lib/aws-codepipeline';
import * as events from 'aws-cdk-lib/aws-events';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface CicdStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class CicdStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: CicdStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    const codeBuildRoleArn = n.roleArn(this.account, n.codeBuildRoleName);
    const codePipelineRoleArn = n.roleArn(this.account, n.codePipelineRoleName);
    const eventBridgeRoleArn = n.roleArn(this.account, n.eventBridgeCodePipelineRoleName);

    // CodeBuild Project
    const project = new codebuild.CfnProject(this, 'CodeBuildLambdaHelloworld', {
      name: n.codeBuildProjectName,
      description: n.codeBuildProjectName,
      visibility: 'PRIVATE',
      serviceRole: codeBuildRoleArn,
      artifacts: { type: 'NO_ARTIFACTS' },
      cache: { type: 'NO_CACHE' },
      environment: {
        image: config.codeBuildEnvironmentImage,
        computeType: config.codeBuildEnvironmentSpec,
        type: config.codeBuildEnvironmentType,
        privilegedMode: true,
        imagePullCredentialsType: 'CODEBUILD',
        environmentVariables: [
          { name: 'ECR_REPOSITORY_NAME', type: 'PLAINTEXT', value: config.ecrRepositoryName },
          { name: 'RELEASE_IMAGE_TAG', type: 'PLAINTEXT', value: config.codePipelineReleaseImageTag },
        ],
      },
      source: {
        type: 'NO_SOURCE',
        buildSpec: [
          'version: 0.2',
          '',
          'phases:',
          '  build:',
          '    commands:',
          '      # Setup ECR Repository URI',
          '      - IMAGE_TAG=$(aws ecr describe-images --repository-name $ECR_REPOSITORY_NAME --region $AWS_DEFAULT_REGION | jq -r ".imageDetails[] | select(.imageTags? and any(.imageTags[]; . == \\"$RELEASE_IMAGE_TAG\\")) | .imageTags[] | select(test(\\"^[0-9].*$\\"))")',
          '      - AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query \'Account\' --output text)',
          '      - ECR_IMAGE_URI="$AWS_ACCOUNT_ID.dkr.ecr.$AWS_DEFAULT_REGION.amazonaws.com/$ECR_REPOSITORY_NAME:$IMAGE_TAG"',
          '      # Update Lambda function',
          `      - aws lambda update-function-code --function-name ${n.lambdaFunctionName} --image-uri $ECR_IMAGE_URI`,
        ].join('\n'),
      },
      timeoutInMinutes: 60,
      queuedTimeoutInMinutes: 480,
      badgeEnabled: false,
      logsConfig: {
        cloudWatchLogs: {
          status: 'ENABLED',
          groupName: n.codeBuildLogGroupName,
        },
        s3Logs: {
          status: 'DISABLED',
          encryptionDisabled: false,
        },
      },
      tags: [
        { key: 'Name', value: n.codeBuildProjectName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // CodePipeline
    const pipeline = new codepipeline.CfnPipeline(this, 'CodePipelineLambdaHelloworld', {
      name: n.codePipelineName,
      roleArn: codePipelineRoleArn,
      restartExecutionOnUpdate: false,
      artifactStore: {
        type: 'S3',
        location: n.artifactBucketName(config.account, config.region),
      },
      stages: [
        {
          name: 'Source',
          actions: [
            {
              name: 'Source',
              runOrder: 1,
              actionTypeId: {
                category: 'Source',
                owner: 'AWS',
                provider: 'ECR',
                version: '1',
              },
              configuration: {
                RepositoryName: config.ecrRepositoryName,
                ImageTag: config.codePipelineReleaseImageTag,
              },
              outputArtifacts: [{ name: 'SourceArtifact' }],
            },
          ],
        },
        {
          name: 'Deploy',
          actions: [
            {
              name: 'Deploy',
              runOrder: 1,
              actionTypeId: {
                category: 'Build',
                owner: 'AWS',
                provider: 'CodeBuild',
                version: '1',
              },
              configuration: {
                ProjectName: n.codeBuildProjectName,
              },
              inputArtifacts: [{ name: 'SourceArtifact' }],
              outputArtifacts: [{ name: 'BuiltArtifact' }],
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

    // EventBridge Rule - triggers pipeline on ECR image push
    const rule = new events.CfnRule(this, 'EventBridgeCodePipelineHelloworld', {
      name: n.eventBridgeRuleName,
      description: n.eventBridgeRuleName,
      state: 'ENABLED',
      eventPattern: {
        source: ['aws.ecr'],
        'detail-type': ['ECR Image Action'],
        detail: {
          'action-type': ['PUSH'],
          'repository-name': [config.ecrRepositoryName],
          'image-tag': [config.codePipelineReleaseImageTag],
          result: ['SUCCESS'],
        },
      },
      targets: [
        {
          id: n.codePipelineName,
          arn: `arn:aws:codepipeline:${config.region}:${config.account}:${n.codePipelineName}`,
          roleArn: eventBridgeRoleArn,
        },
      ],
    });
  }
}
