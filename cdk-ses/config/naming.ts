import { EnvType } from './types';

const SYS = 'template';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,
    hostedZoneName: (domain: string) => domain,
    configurationSetName: `${p}-ses-configurationset`,
    eventDestinationName: `${p}-ses-configurationseteventdestination`,
  };
}
