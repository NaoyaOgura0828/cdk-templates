import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { WafStack } from '../../lib/waf';
import { WafLoggingStack } from '../../lib/wafLogging';
import { devConfig } from '../../config/dev';
import { prodConfig } from '../../config/prod';
import { EnvironmentConfig } from '../../config/types';

// ---------------------------------------------------------------------------
// WafStack (dev config - minimal: no geo block, no IP set)
// ---------------------------------------------------------------------------
describe('WafStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new WafStack(app, 'TestWafStack', {
      config: devConfig,
      env: { account: devConfig.account, region: devConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates WebACL with CLOUDFRONT scope and ALLOW default action', () => {
    template.hasResourceProperties('AWS::WAFv2::WebACL', {
      Name: 'template-dev-waf-webacl',
      Scope: 'CLOUDFRONT',
      DefaultAction: { Allow: {} },
    });
  });

  test('WebACL has required tags', () => {
    template.hasResourceProperties('AWS::WAFv2::WebACL', {
      Tags: Match.arrayWith([
        { Key: 'EnvType', Value: 'dev' },
        { Key: 'Name', Value: 'template-dev-waf-webacl' },
        { Key: 'SystemName', Value: 'template' },
      ]),
    });
  });

  test('WebACL has visibility config with CloudWatch metrics enabled', () => {
    template.hasResourceProperties('AWS::WAFv2::WebACL', {
      VisibilityConfig: {
        CloudWatchMetricsEnabled: true,
        MetricName: 'template-dev-waf-webacl',
        SampledRequestsEnabled: true,
      },
    });
  });

  test('WebACL contains AWSManagedRulesCommonRuleSet at priority 1', () => {
    template.hasResourceProperties('AWS::WAFv2::WebACL', {
      Rules: Match.arrayWith([
        Match.objectLike({
          Name: 'AWSManagedRulesCommonRuleSet',
          Priority: 1,
          OverrideAction: { None: {} },
          Statement: {
            ManagedRuleGroupStatement: {
              VendorName: 'AWS',
              Name: 'AWSManagedRulesCommonRuleSet',
            },
          },
        }),
      ]),
    });
  });

  test('WebACL contains AWSManagedRulesKnownBadInputsRuleSet at priority 2', () => {
    template.hasResourceProperties('AWS::WAFv2::WebACL', {
      Rules: Match.arrayWith([
        Match.objectLike({
          Name: 'AWSManagedRulesKnownBadInputsRuleSet',
          Priority: 2,
          Statement: {
            ManagedRuleGroupStatement: {
              VendorName: 'AWS',
              Name: 'AWSManagedRulesKnownBadInputsRuleSet',
            },
          },
        }),
      ]),
    });
  });

  test('WebACL contains AWSManagedRulesSQLiRuleSet at priority 3', () => {
    template.hasResourceProperties('AWS::WAFv2::WebACL', {
      Rules: Match.arrayWith([
        Match.objectLike({
          Name: 'AWSManagedRulesSQLiRuleSet',
          Priority: 3,
          Statement: {
            ManagedRuleGroupStatement: {
              VendorName: 'AWS',
              Name: 'AWSManagedRulesSQLiRuleSet',
            },
          },
        }),
      ]),
    });
  });

  test('WebACL contains AWSManagedRulesAmazonIpReputationList at priority 4', () => {
    template.hasResourceProperties('AWS::WAFv2::WebACL', {
      Rules: Match.arrayWith([
        Match.objectLike({
          Name: 'AWSManagedRulesAmazonIpReputationList',
          Priority: 4,
        }),
      ]),
    });
  });

  test('WebACL contains AWSManagedRulesAnonymousIpList at priority 5', () => {
    template.hasResourceProperties('AWS::WAFv2::WebACL', {
      Rules: Match.arrayWith([
        Match.objectLike({
          Name: 'AWSManagedRulesAnonymousIpList',
          Priority: 5,
        }),
      ]),
    });
  });

  test('WebACL contains RateLimitRule at priority 6', () => {
    template.hasResourceProperties('AWS::WAFv2::WebACL', {
      Rules: Match.arrayWith([
        Match.objectLike({
          Name: 'RateLimitRule',
          Priority: 6,
          Action: { Block: {} },
          Statement: {
            RateBasedStatement: {
              Limit: 2000,
              AggregateKeyType: 'IP',
            },
          },
        }),
      ]),
    });
  });

  test('dev config does not create GeoBlockRule', () => {
    const resources = template.findResources('AWS::WAFv2::WebACL');
    const aclKey = Object.keys(resources)[0];
    const rules = resources[aclKey].Properties.Rules as Array<{
      Name: string;
    }>;
    const geoRule = rules.find((r) => r.Name === 'GeoBlockRule');
    expect(geoRule).toBeUndefined();
  });

  test('dev config does not create IPSet', () => {
    template.resourceCountIs('AWS::WAFv2::IPSet', 0);
  });

  test('dev config does not create IpSetRule', () => {
    const resources = template.findResources('AWS::WAFv2::WebACL');
    const aclKey = Object.keys(resources)[0];
    const rules = resources[aclKey].Properties.Rules as Array<{
      Name: string;
    }>;
    const ipSetRule = rules.find((r) => r.Name === 'IpSetRule');
    expect(ipSetRule).toBeUndefined();
  });

  test('resource counts are correct for dev', () => {
    template.resourceCountIs('AWS::WAFv2::WebACL', 1);
    template.resourceCountIs('AWS::WAFv2::IPSet', 0);
  });
});

// ---------------------------------------------------------------------------
// WafStack (prod config - with geo block and IP set)
// ---------------------------------------------------------------------------
describe('WafStack with prod config', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new WafStack(app, 'TestWafStackProd', {
      config: prodConfig,
      env: { account: prodConfig.account, region: prodConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates IPSet with configured addresses', () => {
    template.hasResourceProperties('AWS::WAFv2::IPSet', {
      Name: 'template-prod-waf-ipset',
      Scope: 'CLOUDFRONT',
      IPAddressVersion: 'IPV4',
      Addresses: ['198.51.100.0/24', '203.0.113.0/24'],
    });
  });

  test('IPSet has required tags', () => {
    template.hasResourceProperties('AWS::WAFv2::IPSet', {
      Tags: Match.arrayWith([
        { Key: 'EnvType', Value: 'prod' },
        { Key: 'Name', Value: 'template-prod-waf-ipset' },
        { Key: 'SystemName', Value: 'template' },
      ]),
    });
  });

  test('WebACL contains GeoBlockRule at priority 7', () => {
    template.hasResourceProperties('AWS::WAFv2::WebACL', {
      Rules: Match.arrayWith([
        Match.objectLike({
          Name: 'GeoBlockRule',
          Priority: 7,
          Action: { Block: {} },
          Statement: {
            GeoMatchStatement: {
              CountryCodes: ['KP', 'IR', 'CU'],
            },
          },
        }),
      ]),
    });
  });

  test('WebACL contains IpSetRule at priority 8 with BLOCK action', () => {
    template.hasResourceProperties('AWS::WAFv2::WebACL', {
      Rules: Match.arrayWith([
        Match.objectLike({
          Name: 'IpSetRule',
          Priority: 8,
          Action: { Block: {} },
        }),
      ]),
    });
  });

  test('resource counts are correct for prod', () => {
    template.resourceCountIs('AWS::WAFv2::WebACL', 1);
    template.resourceCountIs('AWS::WAFv2::IPSet', 1);
  });
});

// ---------------------------------------------------------------------------
// WafStack with BLOCK default action and ALLOW IP set
// ---------------------------------------------------------------------------
describe('WafStack with custom config', () => {
  test('BLOCK default action and ALLOW ipSetAction', () => {
    const app = new cdk.App();
    const customConfig: EnvironmentConfig = {
      ...devConfig,
      wafDefaultAction: 'BLOCK',
      enableIpSet: true,
      ipSetAction: 'ALLOW',
      ipAddresses: ['10.0.0.0/8'],
    };
    const stack = new WafStack(app, 'TestWafCustom', {
      config: customConfig,
      env: { account: customConfig.account, region: customConfig.region },
    });
    const tmpl = Template.fromStack(stack);

    tmpl.hasResourceProperties('AWS::WAFv2::WebACL', {
      DefaultAction: { Block: {} },
    });

    tmpl.hasResourceProperties('AWS::WAFv2::WebACL', {
      Rules: Match.arrayWith([
        Match.objectLike({
          Name: 'IpSetRule',
          Action: { Allow: {} },
        }),
      ]),
    });
  });

  test('SQLi and Anonymous IP rules excluded when disabled', () => {
    const app = new cdk.App();
    const customConfig: EnvironmentConfig = {
      ...devConfig,
      enableSqliRuleSet: false,
      enableIpReputationList: false,
      enableAnonymousIpList: false,
    };
    const stack = new WafStack(app, 'TestWafMinimal', {
      config: customConfig,
      env: { account: customConfig.account, region: customConfig.region },
    });
    const tmpl = Template.fromStack(stack);

    const resources = tmpl.findResources('AWS::WAFv2::WebACL');
    const aclKey = Object.keys(resources)[0];
    const rules = resources[aclKey].Properties.Rules as Array<{
      Name: string;
    }>;
    const ruleNames = rules.map((r) => r.Name);

    expect(ruleNames).not.toContain('AWSManagedRulesSQLiRuleSet');
    expect(ruleNames).not.toContain('AWSManagedRulesAmazonIpReputationList');
    expect(ruleNames).not.toContain('AWSManagedRulesAnonymousIpList');
    // Common and KnownBadInputs are always present
    expect(ruleNames).toContain('AWSManagedRulesCommonRuleSet');
    expect(ruleNames).toContain('AWSManagedRulesKnownBadInputsRuleSet');
    expect(ruleNames).toContain('RateLimitRule');
  });
});

// ---------------------------------------------------------------------------
// WafLoggingStack (dev config - no S3 archiving)
// ---------------------------------------------------------------------------
describe('WafLoggingStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new WafLoggingStack(app, 'TestWafLoggingStack', {
      config: devConfig,
      env: { account: devConfig.account, region: devConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates CloudWatch log group with correct name prefix', () => {
    template.hasResourceProperties('AWS::Logs::LogGroup', {
      LogGroupName: 'aws-waf-logs-template-dev',
      RetentionInDays: 30,
    });
  });

  test('creates WAF Logging Configuration with CloudWatch destination', () => {
    template.hasResourceProperties('AWS::WAFv2::LoggingConfiguration', {
      LogDestinationConfigs: Match.anyValue(),
    });
  });

  test('WAF Logging Configuration has redacted fields', () => {
    template.hasResourceProperties('AWS::WAFv2::LoggingConfiguration', {
      RedactedFields: [
        { SingleHeader: { name: 'cookie' } },
        { SingleHeader: { name: 'authorization' } },
      ],
    });
  });

  test('dev config does not create S3 bucket for archiving', () => {
    template.resourceCountIs('AWS::S3::Bucket', 0);
  });

  test('dev config does not create Firehose delivery stream', () => {
    template.resourceCountIs('AWS::KinesisFirehose::DeliveryStream', 0);
  });

  test('resource counts are correct for dev', () => {
    template.resourceCountIs('AWS::Logs::LogGroup', 1);
    template.resourceCountIs('AWS::WAFv2::LoggingConfiguration', 1);
  });
});

// ---------------------------------------------------------------------------
// WafLoggingStack (prod config - with S3 archiving)
// ---------------------------------------------------------------------------
describe('WafLoggingStack with S3 archiving', () => {
  let template: Template;
  const s3ArchivingConfig: EnvironmentConfig = {
    ...prodConfig,
    account: '123456789012',
  };

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new WafLoggingStack(app, 'TestWafLoggingProd', {
      config: s3ArchivingConfig,
      env: { account: s3ArchivingConfig.account, region: s3ArchivingConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates S3 bucket for WAF log archiving', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 'template-prod-waf-logs-123456789012',
      BucketEncryption: {
        ServerSideEncryptionConfiguration: [
          {
            ServerSideEncryptionByDefault: {
              SSEAlgorithm: 'AES256',
            },
          },
        ],
      },
    });
  });

  test('S3 bucket has public access blocked', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    });
  });

  test('S3 bucket has lifecycle rule for Glacier transition', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      LifecycleConfiguration: {
        Rules: Match.arrayWith([
          Match.objectLike({
            Transitions: [
              {
                StorageClass: 'GLACIER',
                TransitionInDays: 90,
              },
            ],
          }),
        ]),
      },
    });
  });

  test('creates Firehose delivery stream with S3 destination', () => {
    template.hasResourceProperties('AWS::KinesisFirehose::DeliveryStream', {
      DeliveryStreamName: 'aws-waf-logs-template-prod-firehose',
      DeliveryStreamType: 'DirectPut',
      S3DestinationConfiguration: Match.objectLike({
        Prefix: 'waf-logs/',
        ErrorOutputPrefix: 'waf-logs-errors/',
        CompressionFormat: 'GZIP',
        BufferingHints: {
          IntervalInSeconds: 300,
          SizeInMBs: 5,
        },
      }),
    });
  });

  test('creates IAM role for Firehose', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'template-prod-iam-role-firehose-waf',
      AssumeRolePolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Principal: {
              Service: 'firehose.amazonaws.com',
            },
          }),
        ]),
      },
    });
  });

  test('Firehose IAM role has S3 permissions', () => {
    template.hasResourceProperties('AWS::IAM::Policy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Action: Match.arrayWith([
              's3:GetBucketLocation',
              's3:PutObject',
            ]),
          }),
        ]),
      },
    });
  });

  test('resource counts are correct for prod with S3 archiving', () => {
    template.resourceCountIs('AWS::Logs::LogGroup', 1);
    template.resourceCountIs('AWS::WAFv2::LoggingConfiguration', 1);
    template.resourceCountIs('AWS::S3::Bucket', 1);
    template.resourceCountIs('AWS::KinesisFirehose::DeliveryStream', 1);
    template.resourceCountIs('AWS::IAM::Role', 1);
  });
});

// ---------------------------------------------------------------------------
// WafLoggingStack with undefined log retention
// ---------------------------------------------------------------------------
describe('WafLoggingStack with no log retention', () => {
  test('log group has no retention when logRetentionDays is undefined', () => {
    const app = new cdk.App();
    const customConfig: EnvironmentConfig = {
      ...devConfig,
      logRetentionDays: undefined,
    };
    const stack = new WafLoggingStack(app, 'TestWafLoggingNoRetention', {
      config: customConfig,
      env: { account: customConfig.account, region: customConfig.region },
    });
    const tmpl = Template.fromStack(stack);

    const resources = tmpl.findResources('AWS::Logs::LogGroup');
    const logGroupKey = Object.keys(resources)[0];
    expect(
      resources[logGroupKey].Properties.RetentionInDays,
    ).toBeUndefined();
  });
});
