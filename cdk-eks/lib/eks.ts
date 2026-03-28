import * as cdk from 'aws-cdk-lib';
import * as eks from 'aws-cdk-lib/aws-eks';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface EksStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class EksStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: EksStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Resolve subnet IDs via Fn.importValue (physical name-based cross-stack reference)
    const subnetPublic1aId = cdk.Fn.importValue(n.exportSubnetPublic1aId);
    const subnetPublic1dId = cdk.Fn.importValue(n.exportSubnetPublic1dId);
    const subnetPrivate1aId = cdk.Fn.importValue(n.exportSubnetPrivate1aId);
    const subnetPrivate1dId = cdk.Fn.importValue(n.exportSubnetPrivate1dId);

    // EKS Cluster (L1 CfnCluster)
    const cluster = new eks.CfnCluster(this, 'EksCluster', {
      name: n.eksClusterName,
      version: config.kubernetesVersion,
      roleArn: n.roleArn(config.account, n.eksClusterRoleName),
      accessConfig: {
        bootstrapClusterCreatorAdminPermissions: true,
        authenticationMode: 'API_AND_CONFIG_MAP',
      },
      encryptionConfig: [
        {
          resources: ['secrets'],
          provider: {
            keyArn: n.kmsAliasArn(config.region, config.account),
          },
        },
      ],
      resourcesVpcConfig: {
        subnetIds: [
          subnetPublic1aId,
          subnetPublic1dId,
          subnetPrivate1aId,
          subnetPrivate1dId,
        ],
        endpointPublicAccess: config.isEndpointPublicAccess,
        endpointPrivateAccess: config.isEndpointPrivateAccess,
        publicAccessCidrs: ['0.0.0.0/0'],
      },
      kubernetesNetworkConfig: {
        ipFamily: 'ipv4',
      },
      logging: {
        clusterLogging: {
          enabledTypes: [
            { type: 'api' },
            { type: 'audit' },
            { type: 'authenticator' },
            { type: 'controllerManager' },
            { type: 'scheduler' },
          ],
        },
      },
      tags: [
        { key: 'Name', value: n.eksClusterName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // EKS Addons
    const addons: Array<{
      id: string;
      addonName: string;
      addonVersion: string;
      tagName: string;
    }> = [
      {
        id: 'EksAddonPodIdentityAgent',
        addonName: 'eks-pod-identity-agent',
        addonVersion: config.podIdentityAgentVersion,
        tagName: n.eksAddonPodIdentityAgentName,
      },
      {
        id: 'EksAddonVpcCni',
        addonName: 'vpc-cni',
        addonVersion: config.vpcCniVersion,
        tagName: n.eksAddonVpcCniName,
      },
      {
        id: 'EksAddonCoreDns',
        addonName: 'coredns',
        addonVersion: config.corednsVersion,
        tagName: n.eksAddonCoreDnsName,
      },
      {
        id: 'EksAddonKubeProxy',
        addonName: 'kube-proxy',
        addonVersion: config.kubeProxyVersion,
        tagName: n.eksAddonKubeProxyName,
      },
    ];

    for (const addon of addons) {
      const cfnAddon = new eks.CfnAddon(this, addon.id, {
        clusterName: cluster.ref,
        addonName: addon.addonName,
        addonVersion: addon.addonVersion,
        resolveConflicts: 'OVERWRITE',
        tags: [
          { key: 'Name', value: addon.tagName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });
      cfnAddon.addDependency(cluster);
    }

    // Fargate Profile
    const fargateProfile = new eks.CfnFargateProfile(this, 'EksFargateProfile', {
      clusterName: cluster.ref,
      fargateProfileName: n.eksFargateProfileName,
      podExecutionRoleArn: n.roleArn(config.account, n.eksFargateProfileRoleName),
      subnets: [
        subnetPrivate1aId,
        subnetPrivate1dId,
      ],
      selectors: [
        { namespace: 'default' },
        { namespace: 'kube-system' },
        { namespace: config.customNamespace },
      ],
      tags: [
        { key: 'Name', value: n.eksFargateProfileName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
    fargateProfile.addDependency(cluster);
  }
}
