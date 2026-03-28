import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface Ec2BastionStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class Ec2BastionStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: Ec2BastionStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Lookup VPC and subnet
    const vpc = ec2.Vpc.fromLookup(this, 'VpcLookup', {
      tags: { Name: n.vpcName },
    });

    const securityGroupId = cdk.Fn.importValue(`${n.prefix}-securitygroup-ec2-bastion-id`);

    // UserData script
    const userData = `#!/bin/bash

# Repository update
dnf update -y

# Install packages
dnf install unzip -y
dnf install wget -y

# Install AWSCLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
./aws/install
rm awscliv2.zip

# Download CloudWatchAgent
echo "INFO Download CloudWatchAgent started"
while true; do
  wget https://s3.amazonaws.com/amazoncloudwatch-agent/redhat/amd64/latest/amazon-cloudwatch-agent.rpm
  rpm -U ./amazon-cloudwatch-agent.rpm && break

  # If failed to download, retry after 5 seconds
  echo "WARNING Download CloudWatchAgent faild. retrying..."
  sleep 5
done
echo "INFO Download CloudWatchAgent completed"

# Create CloudWatchAgent Config
cat << 'CWEOF' > /opt/aws/amazon-cloudwatch-agent/bin/config.json
{
  "agent": {
    "metrics_collection_interval": 60,
    "run_as_user": "root"
  },
  "logs": {
    "logs_collected": {
      "files": {
        "collect_list": [
          {
            "file_path": "/var/log/cloud-init-output.log",
            "log_group_name": "${n.cloudInitLogGroupName}",
            "log_stream_name": "{instance_id}"
          }
        ]
      }
    }
  },
  "metrics": {
    "aggregation_dimensions": [
      [
        "InstanceId"
      ]
    ],
    "append_dimensions": {
      "ImageId": "\${aws:ImageId}",
      "InstanceId": "\${aws:InstanceId}",
      "InstanceType": "\${aws:InstanceType}"
    },
    "metrics_collected": {
      "disk": {
        "measurement": [
          "used_percent"
        ],
        "metrics_collection_interval": 60,
        "resources": [
          "*"
        ]
      },
      "mem": {
        "measurement": [
          "mem_used_percent"
        ],
        "metrics_collection_interval": 60
      }
    }
  }
}
CWEOF

# Retrieve metadata
echo "INFO Retrieve metadata started"
while ! curl http://169.254.169.254/latest/meta-data/instance-id; do
  echo "WARNING Failed to retrieve metadata. retrying..."
  sleep 5
done
echo
echo "INFO Retrieve metadata completed"

# Start CloudWatchAgent
echo "INFO CloudWatchAgent starting..."
/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl -a fetch-config -m ec2 -c file:/opt/aws/amazon-cloudwatch-agent/bin/config.json -s
echo "INFO CloudWatchAgent started"

exit 0`;

    // ---------- Launch Template ----------
    const launchTemplate = new ec2.CfnLaunchTemplate(this, 'LaunchTemplateBastion', {
      launchTemplateName: n.launchTemplateBastionName,
      versionDescription: 'Initial Version',
      launchTemplateData: {
        imageId: config.amiId,
        instanceType: config.instanceType,
        keyName: config.keyName,
        securityGroupIds: [securityGroupId],
        blockDeviceMappings: [
          {
            deviceName: '/dev/sda1',
            ebs: {
              volumeSize: config.volumeSize,
              volumeType: config.volumeType,
              iops: config.iops,
              deleteOnTermination: config.isDeleteOnTermination,
              encrypted: config.isEncrypted,
              kmsKeyId: config.isEncrypted
                ? `arn:aws:kms:${config.region}:${this.account}:${n.kmsEbsAliasName}`
                : undefined,
              throughput: config.throughput,
            },
          },
        ],
        iamInstanceProfile: {
          arn: `arn:aws:iam::${this.account}:instance-profile/${n.iamInstanceProfileBastionName}`,
        },
        privateDnsNameOptions: {
          hostnameType: config.hostnameType,
          enableResourceNameDnsARecord: config.isEnableResourceNameDnsARecord,
          enableResourceNameDnsAaaaRecord: config.isEnableResourceNameDnsAAAARecord,
        },
        maintenanceOptions: {
          autoRecovery: config.autoRecovery,
        },
        instanceInitiatedShutdownBehavior: config.instanceInitiatedShutdownBehavior,
        hibernationOptions: {
          configured: config.isHibernation,
        },
        disableApiTermination: config.isDisableApiTermination,
        disableApiStop: config.isDisableApiStop,
        monitoring: {
          enabled: config.isDetailedMonitoring,
        },
        ebsOptimized: config.isEbsOptimized,
        capacityReservationSpecification: {
          capacityReservationPreference: config.capacityReservationPreference,
        },
        placement: {
          tenancy: config.tenancy,
        },
        enclaveOptions: {
          enabled: config.isNitroEnclave,
        },
        metadataOptions: {
          httpEndpoint: config.metadataHttpEndpoint,
          httpTokens: config.metadataHttpTokens,
          instanceMetadataTags: config.instanceMetadataTags,
        },
        tagSpecifications: [
          {
            resourceType: 'instance',
            tags: [
              { key: 'Name', value: n.ec2BastionName },
              { key: 'SystemName', value: n.sys },
              { key: 'EnvType', value: config.envType },
            ],
          },
        ],
        userData: cdk.Fn.base64(userData),
      },
      tagSpecifications: [
        {
          resourceType: 'launch-template',
          tags: [
            { key: 'Name', value: n.launchTemplateBastionName },
            { key: 'SystemName', value: n.sys },
            { key: 'EnvType', value: config.envType },
          ],
        },
      ],
    });

    // ---------- EC2 Instance ----------
    const subnet = ec2.Subnet.fromSubnetAttributes(this, 'SubnetPublic1aLookup', {
      subnetId: cdk.Fn.importValue(`${n.prefix}-subnet-public-1a-id`),
    });

    const instance = new ec2.CfnInstance(this, 'Ec2InstanceBastion', {
      launchTemplate: {
        launchTemplateId: launchTemplate.ref,
        version: '1',
      },
      subnetId: subnet.subnetId,
    });

    // ---------- Elastic IP ----------
    new ec2.CfnEIP(this, 'EipBastion', {
      domain: 'vpc',
      instanceId: instance.ref,
      tags: [
        { key: 'Name', value: n.eipBastionName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
