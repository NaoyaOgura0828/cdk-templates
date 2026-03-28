import { EnvType } from './types';

const SYS = 'gsh';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,

    // GuardDuty
    guardDutyDetectorName: `${p}-guardduty-detector`,

    // Security Hub
    securityHubName: `${p}-securityhub`,

    // Config
    configRecorderName: `${p}-config-recorder`,
    configDeliveryChannelName: `${p}-config-delivery-channel`,
    configBucketName: (account: string) => `${p}-config-bucket-${account}`,
    configRoleName: `${p}-iam-role-config-recorder`,

    // Notification
    snsTopicName: `${p}-findings-topic`,
    guardDutyEventRuleName: `${p}-eventbridge-guardduty-findings`,
    securityHubEventRuleName: `${p}-eventbridge-securityhub-findings`,
    chatbotSlackName: `${p}-chatbot-slack`,

    // ARN helpers
    snsTopicArn: (account: string, region: string) =>
      `arn:aws:sns:${region}:${account}:${p}-findings-topic`,
    configRoleArn: (account: string) =>
      `arn:aws:iam::${account}:role/${p}-iam-role-config-recorder`,
  };
}
