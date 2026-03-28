import * as cdk from 'aws-cdk-lib';
import * as ses from 'aws-cdk-lib/aws-ses';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface SesStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class SesStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: SesStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // VDM Attributes
    new ses.CfnVdmAttributes(this, 'SesVdmAttributes', {
      dashboardAttributes: {
        engagementMetrics: config.engagementMetrics,
      },
      guardianAttributes: {
        optimizedSharedDelivery: config.optimizedSharedDelivery,
      },
    });

    // Configuration Set
    const deliveryOptions: ses.CfnConfigurationSet.DeliveryOptionsProperty = {
      tlsPolicy: config.tlsPolicy,
      ...(config.dedicatedIpPoolName
        ? { sendingPoolName: config.dedicatedIpPoolName }
        : {}),
    };

    const configurationSet = new ses.CfnConfigurationSet(
      this,
      'SesConfigurationSet',
      {
        name: n.configurationSetName,
        sendingOptions: {
          sendingEnabled: config.isSendingEnabled,
        },
        deliveryOptions,
        ...(config.customRedirectDomain
          ? {
              trackingOptions: {
                customRedirectDomain: config.customRedirectDomain,
              },
            }
          : {}),
        reputationOptions: {
          reputationMetricsEnabled: config.isReputationMetricsEnabled,
        },
        suppressionOptions: {
          suppressedReasons: ['BOUNCE', 'COMPLAINT'],
        },
        vdmOptions: {
          dashboardOptions: {
            engagementMetrics: config.engagementMetrics,
          },
          guardianOptions: {
            optimizedSharedDelivery: config.optimizedSharedDelivery,
          },
        },
      },
    );

    // Configuration Set Event Destination
    new ses.CfnConfigurationSetEventDestination(
      this,
      'SesConfigurationSetEventDestination',
      {
        configurationSetName: configurationSet.ref,
        eventDestination: {
          name: n.eventDestinationName,
          enabled: config.isEventDestinationEnabled,
          cloudWatchDestination: {
            dimensionConfigurations: [
              {
                dimensionValueSource: 'messageTag',
                dimensionName: 'messageTag',
                defaultDimensionValue: '0',
              },
              {
                dimensionValueSource: 'emailHeader',
                dimensionName: 'emailHeader',
                defaultDimensionValue: '0',
              },
              {
                dimensionValueSource: 'linkTag',
                dimensionName: 'linkTag',
                defaultDimensionValue: '0',
              },
            ],
          },
          matchingEventTypes: [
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

    // Email Identity
    new ses.CfnEmailIdentity(this, 'SesVerifiedIdentities', {
      emailIdentity: config.sendMailDomain,
      configurationSetAttributes: {
        configurationSetName: configurationSet.ref,
      },
      mailFromAttributes: {
        mailFromDomain: `${config.sendMailSubDomain}.${config.sendMailDomain}`,
        behaviorOnMxFailure: config.behaviorOnMxFailure,
      },
      dkimSigningAttributes: {
        nextSigningKeyLength: config.dkimSigningKeyLength,
      },
      dkimAttributes: {
        signingEnabled: config.isDkimAttributesSigningEnabled,
      },
      feedbackAttributes: {
        emailForwardingEnabled:
          config.isFeedbackAttributesEmailForwardingEnabled,
      },
    });
  }
}
