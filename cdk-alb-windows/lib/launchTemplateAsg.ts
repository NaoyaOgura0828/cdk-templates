import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as autoscaling from 'aws-cdk-lib/aws-autoscaling';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface LaunchTemplateAsgStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class LaunchTemplateAsgStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: LaunchTemplateAsgStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Windows Launch Template
    const lt = new ec2.CfnLaunchTemplate(this, 'LaunchTemplateWindows', {
      launchTemplateName: n.launchTemplateWindowsName,
      versionDescription: 'Initial Version',
      launchTemplateData: {
        imageId: config.windowsAmiId,
        instanceType: config.windowsInstanceType,
        keyName: config.windowsKeyName,
        securityGroupIds: [
          cdk.Fn.importValue(`${n.prefix}-securitygroup-ec2-windows-id`),
        ],
        blockDeviceMappings: [
          {
            deviceName: '/dev/sda1',
            ebs: {
              volumeSize: config.windowsVolumeSize,
              volumeType: config.windowsVolumeType,
              iops: config.windowsIops,
              deleteOnTermination: true,
              encrypted: true,
              kmsKeyId: n.kmsAliasArn(config.region, config.account),
              throughput: config.windowsThroughput,
            },
          },
        ],
        iamInstanceProfile: {
          arn: n.iamInstanceProfileArn(config.account, n.iamInstanceProfileWindowsName),
        },
        disableApiTermination: config.windowsIsDisableApiTermination,
        monitoring: {
          enabled: config.windowsIsDetailedMonitoring,
        },
        metadataOptions: {
          httpEndpoint: config.windowsHttpEndpoint,
          httpTokens: config.windowsHttpTokens,
          instanceMetadataTags: config.windowsInstanceMetadataTags,
        },
        tagSpecifications: [
          {
            resourceType: 'instance',
            tags: [
              { key: 'Name', value: n.ec2WindowsName },
              { key: 'SystemName', value: n.sys },
              { key: 'EnvType', value: config.envType },
            ],
          },
        ],
        userData: cdk.Fn.base64('Coming soon ...'),
      },
      tagSpecifications: [
        {
          resourceType: 'launch-template',
          tags: [
            { key: 'Name', value: n.launchTemplateWindowsName },
            { key: 'SystemName', value: n.sys },
            { key: 'EnvType', value: config.envType },
          ],
        },
      ],
    });

    // Auto Scaling Group
    new autoscaling.CfnAutoScalingGroup(this, 'AutoScalingGroup', {
      autoScalingGroupName: n.asgName,
      launchTemplate: {
        launchTemplateId: lt.ref,
        version: '1',
      },
      minSize: String(config.asgMinSize),
      maxSize: String(config.asgMaxSize),
      desiredCapacity: String(config.asgDesiredCapacity),
      availabilityZones: [
        `${config.region}a`,
        `${config.region}d`,
      ],
      targetGroupArns: [
        cdk.Fn.importValue(`${n.prefix}-tg-arn`),
      ],
      healthCheckType: 'ELB',
      healthCheckGracePeriod: config.asgHealthCheckGracePeriod,
      vpcZoneIdentifier: [
        cdk.Fn.importValue(`${n.prefix}-subnet-private-1a-id`),
        cdk.Fn.importValue(`${n.prefix}-subnet-private-1d-id`),
      ],
      terminationPolicies: ['Default'],
      newInstancesProtectedFromScaleIn: false,
      tags: [
        { key: 'Name', value: n.asgName, propagateAtLaunch: false },
        { key: 'SystemName', value: n.sys, propagateAtLaunch: false },
        { key: 'EnvType', value: config.envType, propagateAtLaunch: false },
      ],
    });
  }
}
