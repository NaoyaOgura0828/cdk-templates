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

    const restApiName = n.restApiName;
    const stageArn = `arn:aws:apigateway:${config.region}::/restapis/*/stages/${config.apiGateway.stageName}`;

    const rules: wafv2.CfnWebACL.RuleProperty[] = [
      // AWS Managed Rules - Common Rule Set
      {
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
          sampledRequestsEnabled: true,
          cloudWatchMetricsEnabled: true,
          metricName: 'AWSManagedRulesCommonRuleSet',
        },
      },
      // AWS Managed Rules - Known Bad Inputs Rule Set
      {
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
          sampledRequestsEnabled: true,
          cloudWatchMetricsEnabled: true,
          metricName: 'AWSManagedRulesKnownBadInputsRuleSet',
        },
      },
      // Rate-based rule
      {
        name: 'RateLimitRule',
        priority: 3,
        action: { block: {} },
        statement: {
          rateBasedStatement: {
            limit: config.waf.rateLimitPerIp,
            aggregateKeyType: 'IP',
          },
        },
        visibilityConfig: {
          sampledRequestsEnabled: true,
          cloudWatchMetricsEnabled: true,
          metricName: 'RateLimitRule',
        },
      },
    ];

    const webAcl = new wafv2.CfnWebACL(this, 'WebAcl', {
      name: n.webAclName,
      description: n.webAclName,
      scope: 'REGIONAL',
      defaultAction: { allow: {} },
      rules,
      visibilityConfig: {
        sampledRequestsEnabled: true,
        cloudWatchMetricsEnabled: true,
        metricName: n.webAclName,
      },
      tags: [
        { key: 'Name', value: n.webAclName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // WebACL Association with API Gateway stage
    // Note: The actual stage ARN must be constructed after deployment.
    // Using a placeholder format for the association.
    new wafv2.CfnWebACLAssociation(this, 'WebAclAssociation', {
      webAclArn: webAcl.attrArn,
      resourceArn: stageArn,
    });
  }
}
