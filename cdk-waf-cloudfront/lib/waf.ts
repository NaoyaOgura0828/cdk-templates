import * as cdk from 'aws-cdk-lib';
import * as wafv2 from 'aws-cdk-lib/aws-wafv2';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface WafStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class WafStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: WafStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    const rules: wafv2.CfnWebACL.RuleProperty[] = [];

    // AWS Managed Rules: Common Rule Set (priority 1)
    rules.push({
      name: 'AWSManagedRulesCommonRuleSet',
      priority: 1,
      overrideAction: { none: {} },
      statement: {
        managedRuleGroupStatement: {
          vendorName: 'AWS',
          name: 'AWSManagedRulesCommonRuleSet',
        },
      },
      visibilityConfig: {
        cloudWatchMetricsEnabled: true,
        metricName: `${n.prefix}-common-rule-set`,
        sampledRequestsEnabled: true,
      },
    });

    // AWS Managed Rules: Known Bad Inputs (priority 2)
    rules.push({
      name: 'AWSManagedRulesKnownBadInputsRuleSet',
      priority: 2,
      overrideAction: { none: {} },
      statement: {
        managedRuleGroupStatement: {
          vendorName: 'AWS',
          name: 'AWSManagedRulesKnownBadInputsRuleSet',
        },
      },
      visibilityConfig: {
        cloudWatchMetricsEnabled: true,
        metricName: `${n.prefix}-known-bad-inputs`,
        sampledRequestsEnabled: true,
      },
    });

    // AWS Managed Rules: SQLi Rule Set (priority 3) - configurable
    if (config.enableSqliRuleSet) {
      rules.push({
        name: 'AWSManagedRulesSQLiRuleSet',
        priority: 3,
        overrideAction: { none: {} },
        statement: {
          managedRuleGroupStatement: {
            vendorName: 'AWS',
            name: 'AWSManagedRulesSQLiRuleSet',
          },
        },
        visibilityConfig: {
          cloudWatchMetricsEnabled: true,
          metricName: `${n.prefix}-sqli-rule-set`,
          sampledRequestsEnabled: true,
        },
      });
    }

    // AWS Managed Rules: Amazon IP Reputation List (priority 4) - configurable
    if (config.enableIpReputationList) {
      rules.push({
        name: 'AWSManagedRulesAmazonIpReputationList',
        priority: 4,
        overrideAction: { none: {} },
        statement: {
          managedRuleGroupStatement: {
            vendorName: 'AWS',
            name: 'AWSManagedRulesAmazonIpReputationList',
          },
        },
        visibilityConfig: {
          cloudWatchMetricsEnabled: true,
          metricName: `${n.prefix}-ip-reputation-list`,
          sampledRequestsEnabled: true,
        },
      });
    }

    // AWS Managed Rules: Anonymous IP List (priority 5) - configurable
    if (config.enableAnonymousIpList) {
      rules.push({
        name: 'AWSManagedRulesAnonymousIpList',
        priority: 5,
        overrideAction: { none: {} },
        statement: {
          managedRuleGroupStatement: {
            vendorName: 'AWS',
            name: 'AWSManagedRulesAnonymousIpList',
          },
        },
        visibilityConfig: {
          cloudWatchMetricsEnabled: true,
          metricName: `${n.prefix}-anonymous-ip-list`,
          sampledRequestsEnabled: true,
        },
      });
    }

    // Rate-based rule (priority 6)
    rules.push({
      name: 'RateLimitRule',
      priority: 6,
      action: { block: {} },
      statement: {
        rateBasedStatement: {
          limit: config.rateLimitPerIp,
          aggregateKeyType: 'IP',
        },
      },
      visibilityConfig: {
        cloudWatchMetricsEnabled: true,
        metricName: `${n.prefix}-rate-limit`,
        sampledRequestsEnabled: true,
      },
    });

    // Geo restriction rule (priority 7) - optional
    if (config.enableGeoBlock && config.blockedCountryCodes.length > 0) {
      rules.push({
        name: 'GeoBlockRule',
        priority: 7,
        action: { block: {} },
        statement: {
          geoMatchStatement: {
            countryCodes: config.blockedCountryCodes,
          },
        },
        visibilityConfig: {
          cloudWatchMetricsEnabled: true,
          metricName: `${n.prefix}-geo-block`,
          sampledRequestsEnabled: true,
        },
      });
    }

    // IP Set (optional)
    let ipSet: wafv2.CfnIPSet | undefined;
    if (config.enableIpSet && config.ipAddresses.length > 0) {
      ipSet = new wafv2.CfnIPSet(this, 'WafIpSet', {
        name: n.ipSetName,
        scope: 'CLOUDFRONT',
        ipAddressVersion: 'IPV4',
        addresses: config.ipAddresses,
        tags: [
          { key: 'Name', value: n.ipSetName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      // IP Set rule (priority 8)
      rules.push({
        name: 'IpSetRule',
        priority: 8,
        action:
          config.ipSetAction === 'ALLOW' ? { allow: {} } : { block: {} },
        statement: {
          ipSetReferenceStatement: {
            arn: ipSet.attrArn,
          },
        },
        visibilityConfig: {
          cloudWatchMetricsEnabled: true,
          metricName: `${n.prefix}-ip-set`,
          sampledRequestsEnabled: true,
        },
      });
    }

    // Default action
    const defaultAction =
      config.wafDefaultAction === 'ALLOW' ? { allow: {} } : { block: {} };

    // WebACL
    new wafv2.CfnWebACL(this, 'WafWebAcl', {
      name: n.webAclName,
      scope: 'CLOUDFRONT',
      defaultAction,
      rules,
      visibilityConfig: {
        cloudWatchMetricsEnabled: true,
        metricName: `${n.prefix}-waf-webacl`,
        sampledRequestsEnabled: true,
      },
      tags: [
        { key: 'Name', value: n.webAclName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });
  }
}
