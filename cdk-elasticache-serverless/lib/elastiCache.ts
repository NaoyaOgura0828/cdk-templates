import * as cdk from 'aws-cdk-lib';
import * as elasticache from 'aws-cdk-lib/aws-elasticache';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface ElastiCacheStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class ElastiCacheStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: ElastiCacheStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Lookup private subnets by Name tag
    const subnetPrivate1a = ec2.Subnet.fromSubnetAttributes(this, 'SubnetPrivate1aLookup', {
      subnetId: cdk.Fn.importValue(`${n.prefix}-subnet-private-1a-id`),
    });
    const subnetPrivate1d = ec2.Subnet.fromSubnetAttributes(this, 'SubnetPrivate1dLookup', {
      subnetId: cdk.Fn.importValue(`${n.prefix}-subnet-private-1d-id`),
    });

    // Lookup security group by Name tag
    const sg = ec2.SecurityGroup.fromLookupByName(
      this,
      'SgElastiCacheLookup',
      n.sgElastiCacheName,
      ec2.Vpc.fromLookup(this, 'VpcLookup', {
        tags: { Name: n.vpcName },
      }),
    );

    // Build optional properties
    const optionalProps: Record<string, unknown> = {};
    if (config.userGroupId) {
      optionalProps.userGroupId = config.userGroupId;
    }
    if (config.finalSnapshotName) {
      optionalProps.finalSnapshotName = config.finalSnapshotName;
    }

    const serverlessCache = new elasticache.CfnServerlessCache(this, 'ElastiCacheServerlessRedis', {
      serverlessCacheName: n.elastiCacheName,
      description: n.elastiCacheName,
      engine: 'redis',
      majorEngineVersion: config.majorEngineVersion,
      subnetIds: [subnetPrivate1a.subnetId, subnetPrivate1d.subnetId],
      securityGroupIds: [sg.securityGroupId],
      kmsKeyId: n.kmsKeyAlias,
      snapshotRetentionLimit: config.snapshotRetentionLimit,
      dailySnapshotTime: config.dailySnapshotTime,
      cacheUsageLimits: {
        dataStorage: {
          unit: 'GB',
          minimum: config.dataStorageMinimum,
          maximum: config.dataStorageMaximum,
        },
        ecpuPerSecond: {
          minimum: config.ecpuPerSecondMinimum,
          maximum: config.ecpuPerSecondMaximum,
        },
      },
      ...optionalProps,
      tags: [
        { key: 'Name', value: n.elastiCacheName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
