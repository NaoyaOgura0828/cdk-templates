import * as cdk from 'aws-cdk-lib';
import * as opensearchserverless from 'aws-cdk-lib/aws-opensearchserverless';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface OpenSearchServerlessStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class OpenSearchServerlessStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: OpenSearchServerlessStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Encryption Policy
    const encryptionPolicyBody = config.useCustomKmsKey
      ? {
          Rules: [
            {
              ResourceType: 'collection',
              Resource: [`collection/${config.collectionName}`],
            },
          ],
          AWSOwnedKey: false,
          KmsARN: `arn:aws:kms:${config.region}:${config.account}:alias/${n.prefix}-kms-opensearch-serverless`,
        }
      : {
          Rules: [
            {
              ResourceType: 'collection',
              Resource: [`collection/${config.collectionName}`],
            },
          ],
          AWSOwnedKey: true,
        };

    const encryptionPolicy = new opensearchserverless.CfnSecurityPolicy(this, 'EncryptionPolicy', {
      name: n.encryptionPolicyName,
      type: 'encryption',
      description: `Encryption policy for ${config.collectionName}`,
      policy: JSON.stringify(encryptionPolicyBody),
    });

    // Network Policy
    let networkPolicyBody: object[];
    let vpcEndpoint: opensearchserverless.CfnVpcEndpoint | undefined;

    if (config.enableVpcAccess) {
      // Lookup VPC and subnets for VPC endpoint
      const vpc = ec2.Vpc.fromLookup(this, 'VpcLookup', {
        tags: { Name: n.vpcName },
      });

      const sg = ec2.SecurityGroup.fromLookupByName(
        this,
        'SgOpenSearchLookup',
        n.sgOpenSearchName,
        vpc,
      );

      const subnetPrivate1a = ec2.Subnet.fromSubnetAttributes(this, 'SubnetPrivate1aLookup', {
        subnetId: cdk.Fn.importValue(`${n.prefix}-subnet-private-1a-id`),
      });
      const subnetPrivate1d = ec2.Subnet.fromSubnetAttributes(this, 'SubnetPrivate1dLookup', {
        subnetId: cdk.Fn.importValue(`${n.prefix}-subnet-private-1d-id`),
      });

      // VPC Endpoint
      vpcEndpoint = new opensearchserverless.CfnVpcEndpoint(this, 'VpcEndpoint', {
        name: n.vpcEndpointName,
        vpcId: vpc.vpcId,
        subnetIds: [subnetPrivate1a.subnetId, subnetPrivate1d.subnetId],
        securityGroupIds: [sg.securityGroupId],
      });

      networkPolicyBody = [
        {
          Rules: [
            {
              ResourceType: 'collection',
              Resource: [`collection/${config.collectionName}`],
            },
            {
              ResourceType: 'dashboard',
              Resource: [`collection/${config.collectionName}`],
            },
          ],
          AllowFromPublic: false,
          SourceVPCEs: [vpcEndpoint.attrId],
        },
      ];
    } else {
      networkPolicyBody = [
        {
          Rules: [
            {
              ResourceType: 'collection',
              Resource: [`collection/${config.collectionName}`],
            },
            {
              ResourceType: 'dashboard',
              Resource: [`collection/${config.collectionName}`],
            },
          ],
          AllowFromPublic: true,
        },
      ];
    }

    const networkPolicy = new opensearchserverless.CfnSecurityPolicy(this, 'NetworkPolicy', {
      name: n.networkPolicyName,
      type: 'network',
      description: `Network policy for ${config.collectionName}`,
      policy: JSON.stringify(networkPolicyBody),
    });

    // Data Access Policy
    const dataAccessPolicyBody = [
      {
        Rules: [
          {
            ResourceType: 'index',
            Resource: [`index/${config.collectionName}/*`],
            Permission: [
              'aoss:CreateIndex',
              'aoss:DeleteIndex',
              'aoss:UpdateIndex',
              'aoss:DescribeIndex',
              'aoss:ReadDocument',
              'aoss:WriteDocument',
            ],
          },
          {
            ResourceType: 'collection',
            Resource: [`collection/${config.collectionName}`],
            Permission: [
              'aoss:CreateCollectionItems',
              'aoss:DeleteCollectionItems',
              'aoss:UpdateCollectionItems',
              'aoss:DescribeCollectionItems',
            ],
          },
        ],
        Principal: config.dataAccessPrincipalArns,
        Description: `Data access policy for ${config.collectionName}`,
      },
    ];

    const dataAccessPolicy = new opensearchserverless.CfnAccessPolicy(this, 'DataAccessPolicy', {
      name: n.dataAccessPolicyName,
      type: 'data',
      description: `Data access policy for ${config.collectionName}`,
      policy: JSON.stringify(dataAccessPolicyBody),
    });

    // Collection
    const collection = new opensearchserverless.CfnCollection(this, 'Collection', {
      name: config.collectionName,
      type: config.collectionType,
      description: `${n.prefix} OpenSearch Serverless collection`,
      standbyReplicas: config.standbyReplicas,
      tags: [
        { key: 'Name', value: config.collectionName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Ensure policies are created before the collection
    collection.addDependency(encryptionPolicy);
    collection.addDependency(networkPolicy);
    collection.addDependency(dataAccessPolicy);
  }
}
