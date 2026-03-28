import * as cdk from 'aws-cdk-lib';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface RdsStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class RdsStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: RdsStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Lookup private subnets
    const subnetPrivate1a = ec2.Subnet.fromSubnetAttributes(this, 'SubnetPrivate1aLookup', {
      subnetId: cdk.Fn.importValue(`${n.prefix}-subnet-private-1a-id`),
    });
    const subnetPrivate1d = ec2.Subnet.fromSubnetAttributes(this, 'SubnetPrivate1dLookup', {
      subnetId: cdk.Fn.importValue(`${n.prefix}-subnet-private-1d-id`),
    });

    // Lookup security group
    const sg = ec2.SecurityGroup.fromLookupByName(
      this,
      'SgAuroraLookup',
      n.sgAuroraName,
      ec2.Vpc.fromLookup(this, 'VpcLookup', {
        tags: { Name: n.vpcName },
      }),
    );

    // Lookup monitoring role
    const monitoringRoleArn = `arn:aws:iam::${this.account}:role/${n.rdsEnhancedMonitoringRoleName}`;

    // DB Subnet Group
    const dbSubnetGroup = new rds.CfnDBSubnetGroup(this, 'DbSubnetGroup', {
      dbSubnetGroupName: n.dbSubnetGroupName,
      dbSubnetGroupDescription: n.dbSubnetGroupName,
      subnetIds: [subnetPrivate1a.subnetId, subnetPrivate1d.subnetId],
      tags: [
        { key: 'Name', value: n.dbSubnetGroupName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Aurora Serverless v2 Cluster
    const dbCluster = new rds.CfnDBCluster(this, 'AuroraCluster', {
      dbClusterIdentifier: n.dbClusterIdentifier,
      engine: config.rdsEngine,
      engineVersion: config.rdsEngineVersion,
      databaseName: config.rdsDbName,
      masterUsername: config.rdsMasterUsername,
      manageMasterUserPassword: true,
      dbSubnetGroupName: dbSubnetGroup.ref,
      vpcSecurityGroupIds: [sg.securityGroupId],
      storageEncrypted: true,
      kmsKeyId: n.kmsKeyAlias,
      backupRetentionPeriod: config.rdsBackupRetentionDays,
      preferredMaintenanceWindow: config.rdsPreferredMaintenanceWindow,
      preferredBackupWindow: config.rdsPreferredBackupWindow,
      deletionProtection: config.rdsDeletionProtection,
      enableCloudwatchLogsExports: ['postgresql', 'upgrade'],
      serverlessV2ScalingConfiguration: {
        minCapacity: config.rdsMinAcu,
        maxCapacity: config.rdsMaxAcu,
      },
      tags: [
        { key: 'Name', value: n.dbClusterIdentifier },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Aurora DB Instance
    const dbInstance = new rds.CfnDBInstance(this, 'AuroraInstance', {
      dbInstanceIdentifier: n.dbInstanceIdentifier,
      dbClusterIdentifier: dbCluster.ref,
      dbInstanceClass: 'db.serverless',
      engine: config.rdsEngine,
      enablePerformanceInsights: config.rdsEnablePerformanceInsights,
      monitoringInterval: config.rdsEnhancedMonitoringInterval,
      monitoringRoleArn: config.rdsEnhancedMonitoringInterval > 0 ? monitoringRoleArn : undefined,
      autoMinorVersionUpgrade: true,
      tags: [
        { key: 'Name', value: n.dbInstanceIdentifier },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
