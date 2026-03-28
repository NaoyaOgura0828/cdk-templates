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
    const tagMutability = config.ecrImageTagMutability === 'MUTABLE'
      ? ecr.TagMutability.MUTABLE
      : ecr.TagMutability.IMMUTABLE;

    const repo = new ecr.Repository(this, 'EcrBastion', {
      repositoryName: n.bastionRepoName,
      imageTagMutability: tagMutability,
      encryption: ecr.RepositoryEncryption.AES_256,
      imageScanOnPush: false,
      emptyOnDelete: config.ecrEmptyOnDelete,
      removalPolicy: config.ecrEmptyOnDelete ? cdk.RemovalPolicy.DESTROY : cdk.RemovalPolicy.RETAIN,
    });

    repo.addLifecycleRule({
      rulePriority: 1,
      description: `Delete more than ${config.ecrMaxImageCount} images`,
      tagStatus: ecr.TagStatus.ANY,
      maxImageCount: config.ecrMaxImageCount,
    });
  }
}
