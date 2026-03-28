import * as cdk from 'aws-cdk-lib';
import * as ecr from 'aws-cdk-lib/aws-ecr';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface EcrStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class EcrStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: EcrStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);
    const repoName = n.ecrRepositoryName(config.ecrRepositoryName);

    const tagMutability = config.ecrImageTagMutability === 'MUTABLE'
      ? ecr.TagMutability.MUTABLE
      : ecr.TagMutability.IMMUTABLE;

    const repo = new ecr.Repository(this, 'EcrRepository', {
      repositoryName: repoName,
      imageTagMutability: tagMutability,
      encryption: ecr.RepositoryEncryption.AES_256,
      emptyOnDelete: config.ecrEmptyOnDelete,
      removalPolicy: config.ecrEmptyOnDelete
        ? cdk.RemovalPolicy.DESTROY
        : cdk.RemovalPolicy.RETAIN,
    });

    repo.addLifecycleRule({
      rulePriority: 1,
      description: 'Keep latest tagged images',
      tagPrefixList: ['latest'],
      tagStatus: ecr.TagStatus.TAGGED,
      maxImageCount: 999,
    });
    repo.addLifecycleRule({
      rulePriority: 2,
      description: `Keep up to ${config.ecrMaxImageCount} images`,
      tagStatus: ecr.TagStatus.ANY,
      maxImageCount: config.ecrMaxImageCount,
    });

    cdk.Tags.of(repo).add('Name', repoName);
    cdk.Tags.of(repo).add('SystemName', n.sys);
    cdk.Tags.of(repo).add('EnvType', config.envType);
  }
}
