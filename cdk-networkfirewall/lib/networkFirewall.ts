import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as networkfirewall from 'aws-cdk-lib/aws-networkfirewall';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface NetworkFirewallStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class NetworkFirewallStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: NetworkFirewallStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);
    const tags = [
      { key: 'SystemName', value: n.sys },
      { key: 'EnvType', value: config.envType },
    ];

    // Lookup VPC and subnets by name tag (resolved at synth time)
    const vpc = ec2.Vpc.fromLookup(this, 'Vpc', {
      vpcName: n.vpcName,
    });

    // AWS Managed Stateful Rule Groups
    const managedRuleGroups = [
      'AbusedLegitBotNetCommandAndControlDomainsActionOrder',
      'AbusedLegitMalwareDomainsActionOrder',
      'BotNetCommandAndControlDomainsActionOrder',
      'MalwareDomainsActionOrder',
      'ThreatSignaturesBotnetActionOrder',
      'ThreatSignaturesBotnetWebActionOrder',
      'ThreatSignaturesDoSActionOrder',
      'ThreatSignaturesEmergingEventsActionOrder',
      'ThreatSignaturesExploitsActionOrder',
      'ThreatSignaturesIOCActionOrder',
      'ThreatSignaturesMalwareActionOrder',
      'ThreatSignaturesMalwareCoinminingActionOrder',
      'ThreatSignaturesMalwareMobileActionOrder',
      'ThreatSignaturesMalwareWebActionOrder',
      'ThreatSignaturesPhishingActionOrder',
      'ThreatSignaturesScannersActionOrder',
      'ThreatSignaturesSuspectActionOrder',
      'ThreatSignaturesWebAttacksActionOrder',
      'ThreatSignaturesMalwareStrictOrder',
      'ThreatSignaturesMalwareCoinminingStrictOrder',
    ];

    const statefulRuleGroupReferences = managedRuleGroups.map((name) => ({
      resourceArn: `arn:aws:network-firewall:${config.region}:aws-managed:stateful-rulegroup/${name}`,
    }));

    // Firewall Policy
    const firewallPolicy = new networkfirewall.CfnFirewallPolicy(this, 'FirewallPolicy', {
      firewallPolicyName: n.firewallPolicyName,
      description: n.firewallPolicyName,
      firewallPolicy: {
        statelessDefaultActions: ['aws:pass'],
        statelessFragmentDefaultActions: ['aws:pass'],
        statefulRuleGroupReferences,
      },
      tags: [{ key: 'Name', value: n.firewallPolicyName }, ...tags],
    });

    // Firewall - uses private subnet IDs from VPC lookup
    const privateSubnets = vpc.privateSubnets;
    const subnetMappings = privateSubnets.map((subnet) => ({
      subnetId: subnet.subnetId,
      ipAddressType: 'IPV4',
    }));

    const firewall = new networkfirewall.CfnFirewall(this, 'NetworkFirewall', {
      firewallName: n.firewallName,
      description: n.firewallName,
      vpcId: vpc.vpcId,
      subnetMappings,
      deleteProtection: config.isDeleteProtection,
      subnetChangeProtection: config.isSubnetChangeProtection,
      firewallPolicyArn: firewallPolicy.attrFirewallPolicyArn,
      firewallPolicyChangeProtection: config.isPolicyChangeProtection,
      tags: [{ key: 'Name', value: n.firewallName }, ...tags],
    });

    // Logging Configuration
    new networkfirewall.CfnLoggingConfiguration(this, 'LoggingConfiguration', {
      firewallArn: firewall.ref,
      loggingConfiguration: {
        logDestinationConfigs: [
          {
            logType: 'ALERT',
            logDestinationType: 'CloudWatchLogs',
            logDestination: {
              logGroup: n.firewallAlertLogGroupName,
            },
          },
        ],
      },
    });
  }
}
