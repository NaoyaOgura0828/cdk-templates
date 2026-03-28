import { EnvType } from './types';

const SYS = 'mon';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,

    // SNS
    snsTopicName: `${p}-alarm-topic`,
    snsTopicArn: (account: string, region: string) =>
      `arn:aws:sns:${region}:${account}:${p}-alarm-topic`,

    // Chatbot
    chatbotConfigName: `${p}-chatbot-slack`,
    chatbotRoleName: `${p}-chatbot-role`,

    // Alarms
    alarmName: (service: string, metric: string) =>
      `${p}-alarm-${service}-${metric}`,

    // Dashboard
    dashboardName: `${p}-dashboard`,
  };
}
