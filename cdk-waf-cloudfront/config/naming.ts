import { EnvType } from './types';

const SYS = 'template';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,
    webAclName: `${p}-waf-webacl`,
    ipSetName: `${p}-waf-ipset`,
    wafLogGroupName: `aws-waf-logs-${p}`,
    firehoseDeliveryStreamName: `aws-waf-logs-${p}-firehose`,
    firehoseBucketName: (account: string) => `${p}-waf-logs-${account}`,
    firehoseRoleName: `${p}-iam-role-firehose-waf`,
  };
}
