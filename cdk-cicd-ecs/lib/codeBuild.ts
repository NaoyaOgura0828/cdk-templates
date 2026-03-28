import * as cdk from 'aws-cdk-lib';
import * as codebuild from 'aws-cdk-lib/aws-codebuild';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface CodeBuildStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class CodeBuildStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: CodeBuildStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);
    const imagePushRoleArn = n.roleArn(this.account, n.codeBuildImagePushRoleName);

    new codebuild.CfnProject(this, 'ImagePush', {
      name: n.imagePushProjectName,
      description: 'Build Docker image and push to ECR',
      serviceRole: imagePushRoleArn,
      artifacts: { type: 'CODEPIPELINE' },
      environment: {
        type: 'LINUX_CONTAINER',
        computeType: config.codeBuildComputeType,
        image: config.codeBuildEnvironmentImage,
        privilegedMode: true,
        environmentVariables: [
          { name: 'AWS_DEFAULT_REGION', value: config.region },
          { name: 'REPOSITORY_NAME', value: config.ecrRepositoryName },
        ],
      },
      source: {
        type: 'CODEPIPELINE',
        buildSpec: [
          'version: 0.2',
          'phases:',
          '  pre_build:',
          '    commands:',
          '      - echo "Logging in to ECR..."',
          '      - ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)',
          '      - ECR_URI=${ACCOUNT_ID}.dkr.ecr.${AWS_DEFAULT_REGION}.amazonaws.com',
          '      - aws ecr get-login-password --region ${AWS_DEFAULT_REGION} | docker login --username AWS --password-stdin ${ECR_URI}',
          '      - IMAGE_URI=${ECR_URI}/${REPOSITORY_NAME}',
          '      - COMMIT_HASH=$(echo $CODEBUILD_RESOLVED_SOURCE_VERSION | cut -c 1-7)',
          '      - IMAGE_TAG=${COMMIT_HASH:=latest}',
          '  build:',
          '    commands:',
          '      - echo "Building Docker image..."',
          '      - docker build -t ${IMAGE_URI}:${IMAGE_TAG} .',
          '      - docker tag ${IMAGE_URI}:${IMAGE_TAG} ${IMAGE_URI}:latest',
          '  post_build:',
          '    commands:',
          '      - echo "Pushing Docker image..."',
          '      - docker push ${IMAGE_URI}:${IMAGE_TAG}',
          '      - docker push ${IMAGE_URI}:latest',
          '      - printf \'{"ImageURI":"%s"}\' ${IMAGE_URI}:${IMAGE_TAG} > imageDetail.json',
          'artifacts:',
          '  files:',
          '    - imageDetail.json',
        ].join('\n'),
      },
      timeoutInMinutes: 30,
      tags: [
        { key: 'Name', value: n.imagePushProjectName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
