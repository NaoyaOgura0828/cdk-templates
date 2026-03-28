import { EnvType } from './types';

const SYS = 'template';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,
    contentBucketName: (account: string, suffix: string) =>
      `${p}-s3-content-${suffix}-${account}`,
    accessLogBucketName: (account: string, suffix: string) =>
      `${p}-s3-accesslog-${suffix}-${account}`,
    oacName: `${p}-cloudfront-oac`,
    distributionComment: `${p}-cloudfront-distribution`,
    hostedZoneName: (domain: string) => domain,
  };
}
