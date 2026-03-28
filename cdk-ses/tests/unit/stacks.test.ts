import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { Route53Stack } from '../../lib/route53';
import { SesStack } from '../../lib/ses';
import { devConfig } from '../../config/dev';

describe('Route53Stack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new Route53Stack(app, 'TestRoute53Stack', {
      config: devConfig,
      env: { account: devConfig.account, region: devConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates HostedZone with correct domain name', () => {
    template.hasResourceProperties('AWS::Route53::HostedZone', {
      Name: devConfig.parentNakedDomain,
      HostedZoneConfig: {
        Comment: 'Domain for Bastion',
      },
    });
  });

  test('HostedZone has required tags', () => {
    template.hasResourceProperties('AWS::Route53::HostedZone', {
      HostedZoneTags: Match.arrayWith([
        { Key: 'EnvType', Value: 'dev' },
        { Key: 'Name', Value: devConfig.parentNakedDomain },
        { Key: 'SystemName', Value: 'template' },
      ]),
    });
  });
});

describe('SesStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new SesStack(app, 'TestSesStack', {
      config: devConfig,
      env: { account: devConfig.account, region: devConfig.region },
    });
    template = Template.fromStack(stack);
  });

  test('creates VDM Attributes with engagement metrics and optimized shared delivery', () => {
    template.hasResourceProperties('AWS::SES::VdmAttributes', {
      DashboardAttributes: {
        EngagementMetrics: 'ENABLED',
      },
      GuardianAttributes: {
        OptimizedSharedDelivery: 'ENABLED',
      },
    });
  });

  test('creates ConfigurationSet with correct name and sending options', () => {
    template.hasResourceProperties('AWS::SES::ConfigurationSet', {
      Name: 'template-dev-ses-configurationset',
      SendingOptions: {
        SendingEnabled: true,
      },
    });
  });

  test('ConfigurationSet has correct delivery options', () => {
    template.hasResourceProperties('AWS::SES::ConfigurationSet', {
      DeliveryOptions: {
        TlsPolicy: 'OPTIONAL',
      },
    });
  });

  test('ConfigurationSet has reputation options', () => {
    template.hasResourceProperties('AWS::SES::ConfigurationSet', {
      ReputationOptions: {
        ReputationMetricsEnabled: true,
      },
    });
  });

  test('ConfigurationSet has suppression options for BOUNCE and COMPLAINT', () => {
    template.hasResourceProperties('AWS::SES::ConfigurationSet', {
      SuppressionOptions: {
        SuppressedReasons: ['BOUNCE', 'COMPLAINT'],
      },
    });
  });

  test('ConfigurationSet has VDM options', () => {
    template.hasResourceProperties('AWS::SES::ConfigurationSet', {
      VdmOptions: {
        DashboardOptions: {
          EngagementMetrics: 'ENABLED',
        },
        GuardianOptions: {
          OptimizedSharedDelivery: 'ENABLED',
        },
      },
    });
  });

  test('ConfigurationSet does not have TrackingOptions when customRedirectDomain is not set', () => {
    template.hasResourceProperties('AWS::SES::ConfigurationSet', {
      Name: 'template-dev-ses-configurationset',
    });
    const resources = template.findResources('AWS::SES::ConfigurationSet');
    const configSetKey = Object.keys(resources)[0];
    expect(resources[configSetKey].Properties.TrackingOptions).toBeUndefined();
  });

  test('ConfigurationSet does not have SendingPoolName when dedicatedIpPoolName is not set', () => {
    const resources = template.findResources('AWS::SES::ConfigurationSet');
    const configSetKey = Object.keys(resources)[0];
    expect(
      resources[configSetKey].Properties.DeliveryOptions.SendingPoolName,
    ).toBeUndefined();
  });

  test('creates ConfigurationSetEventDestination with CloudWatch destination', () => {
    template.hasResourceProperties(
      'AWS::SES::ConfigurationSetEventDestination',
      {
        EventDestination: {
          Name: 'template-dev-ses-configurationseteventdestination',
          Enabled: true,
          CloudWatchDestination: {
            DimensionConfigurations: [
              {
                DimensionValueSource: 'messageTag',
                DimensionName: 'messageTag',
                DefaultDimensionValue: '0',
              },
              {
                DimensionValueSource: 'emailHeader',
                DimensionName: 'emailHeader',
                DefaultDimensionValue: '0',
              },
              {
                DimensionValueSource: 'linkTag',
                DimensionName: 'linkTag',
                DefaultDimensionValue: '0',
              },
            ],
          },
        },
      },
    );
  });

  test('ConfigurationSetEventDestination has all matching event types', () => {
    template.hasResourceProperties(
      'AWS::SES::ConfigurationSetEventDestination',
      {
        EventDestination: {
          MatchingEventTypes: [
            'send',
            'renderingFailure',
            'reject',
            'delivery',
            'bounce',
            'complaint',
            'deliveryDelay',
            'subscription',
            'open',
            'click',
          ],
        },
      },
    );
  });

  test('creates EmailIdentity with correct domain', () => {
    template.hasResourceProperties('AWS::SES::EmailIdentity', {
      EmailIdentity: 'ogura-linux.dev',
    });
  });

  test('EmailIdentity has correct mail-from attributes', () => {
    template.hasResourceProperties('AWS::SES::EmailIdentity', {
      MailFromAttributes: {
        MailFromDomain: 'mail.ogura-linux.dev',
        BehaviorOnMxFailure: 'USE_DEFAULT_VALUE',
      },
    });
  });

  test('EmailIdentity has correct DKIM signing attributes', () => {
    template.hasResourceProperties('AWS::SES::EmailIdentity', {
      DkimSigningAttributes: {
        NextSigningKeyLength: 'RSA_2048_BIT',
      },
      DkimAttributes: {
        SigningEnabled: true,
      },
    });
  });

  test('EmailIdentity has feedback attributes', () => {
    template.hasResourceProperties('AWS::SES::EmailIdentity', {
      FeedbackAttributes: {
        EmailForwardingEnabled: true,
      },
    });
  });

  test('resource counts are correct', () => {
    template.resourceCountIs('AWS::SES::VdmAttributes', 1);
    template.resourceCountIs('AWS::SES::ConfigurationSet', 1);
    template.resourceCountIs('AWS::SES::ConfigurationSetEventDestination', 1);
    template.resourceCountIs('AWS::SES::EmailIdentity', 1);
  });
});

describe('SesStack with optional fields', () => {
  test('ConfigurationSet includes optional fields when provided', () => {
    const app = new cdk.App();
    const configWithOptionals = {
      ...devConfig,
      dedicatedIpPoolName: 'my-pool',
      customRedirectDomain: 'tracking.example.com',
    };
    const stack = new SesStack(app, 'TestSesStackOptionals', {
      config: configWithOptionals,
      env: { account: devConfig.account, region: devConfig.region },
    });
    const tmpl = Template.fromStack(stack);

    tmpl.hasResourceProperties('AWS::SES::ConfigurationSet', {
      DeliveryOptions: {
        TlsPolicy: 'OPTIONAL',
        SendingPoolName: 'my-pool',
      },
      TrackingOptions: {
        CustomRedirectDomain: 'tracking.example.com',
      },
    });
  });
});
