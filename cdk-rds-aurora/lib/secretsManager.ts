import * as cdk from 'aws-cdk-lib';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface SecretsManagerStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class SecretsManagerStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: SecretsManagerStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    const secret = new secretsmanager.CfnSecret(this, 'RdsMasterCredentials', {
      name: n.secretName,
      description: `Master credentials for ${n.dbClusterIdentifier}`,
      generateSecretString: {
        secretStringTemplate: JSON.stringify({
          username: config.rdsMasterUsername,
          dbname: config.rdsDbName,
          engine: config.rdsEngine,
          host: '',
          port: 5432,
        }),
        generateStringKey: 'password',
        excludePunctuation: true,
        passwordLength: 32,
      },
      tags: [
        { key: 'Name', value: n.secretName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Auto-rotation schedule
    new secretsmanager.CfnRotationSchedule(this, 'RdsMasterCredentialsRotation', {
      secretId: secret.ref,
      rotationRules: {
        automaticallyAfterDays: 30,
      },
    });
  }
}
