# How to Add a New Template

This guide explains how to create a new CDK template following the conventions used in this repository.

## Step 1: Create the directory structure

Create the template directory with the standard layout. Use the naming convention `cdk-{service}-{purpose}`.

```bash
cd /path/to/cdk-templates

mkdir -p cdk-my-new-template/{bin,config,lib,tests/unit}
cd cdk-my-new-template
```

## Step 2: Initialize the project

Create `package.json`:

```bash
npm init -y
```

Install dependencies:

```bash
npm install aws-cdk-lib constructs
npm install -D typescript @types/node @types/jest jest ts-jest aws-cdk
```

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["es2020"],
    "declaration": true,
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noImplicitThis": true,
    "alwaysStrict": true,
    "noUnusedLocals": false,
    "noUnusedParameters": false,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": false,
    "inlineSourceMap": true,
    "inlineSources": true,
    "experimentalDecorators": true,
    "strictPropertyInitialization": false,
    "typeRoots": ["./node_modules/@types"],
    "outDir": ".",
    "rootDir": "."
  },
  "exclude": ["node_modules", "cdk.out"]
}
```

Create `jest.config.js`:

```javascript
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  transform: {
    '^.+\\.tsx?$': 'ts-jest',
  },
};
```

Create `cdk.json`:

```json
{
  "app": "npx ts-node bin/app.ts",
  "watch": {
    "include": ["**"],
    "exclude": [
      "README.md",
      "cdk*.json",
      "**/*.d.ts",
      "**/*.js",
      "tsconfig.json",
      "package*.json",
      "yarn.lock",
      "node_modules",
      "test"
    ]
  },
  "context": {
    "@aws-cdk/aws-lambda:recognizeLayerVersion": true,
    "@aws-cdk/core:checkSecretUsage": true,
    "@aws-cdk/core:target-partitions": ["aws"]
  }
}
```

## Step 3: Create config/types.ts

Define the environment type and the configuration interface with all parameters your template needs.

```typescript
// config/types.ts
export type EnvType = 'dev' | 'prod';

export interface EnvironmentConfig {
  readonly envType: EnvType;
  readonly account: string;
  readonly region: string;

  // Add your template-specific parameters here
  readonly vpcCidrBlock: string;
  readonly isEnableFeatureX: boolean;
}
```

Keep all environment-varying values in this interface. Do not hardcode them in stacks.

## Step 4: Create config/naming.ts

Centralize all resource names using the `{system}-{envType}-{resource}` pattern.

```typescript
// config/naming.ts
import { EnvType } from './types';

const SYS = 'myproject';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,

    // Add resource names
    vpcName: `${p}-vpc`,
    // ...
  };
}
```

## Step 5: Create config/dev.ts and config/prod.ts

Provide concrete values for each environment.

```typescript
// config/dev.ts
import { EnvironmentConfig } from './types';

export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  vpcCidrBlock: '10.0.0.0/16',
  isEnableFeatureX: false,
};
```

```typescript
// config/prod.ts
import { EnvironmentConfig } from './types';

export const prodConfig: EnvironmentConfig = {
  envType: 'prod',
  account: 'PLACEHOLDER',
  region: 'ap-northeast-1',

  vpcCidrBlock: '10.1.0.0/16',
  isEnableFeatureX: true,
};
```

> [!NOTE]
> Use `'PLACEHOLDER'` for the account ID in committed code. Each developer replaces it with their own account ID locally.

## Step 6: Create stacks in lib/

Create one stack file per logical resource group. Each stack receives the `EnvironmentConfig` via props.

Define a custom props interface:

```typescript
// lib/network.ts
import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

interface NetworkStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class NetworkStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: NetworkStackProps) {
    super(scope, id, props);

    const n = naming(props.config.envType);

    // Create resources using props.config and n for names
    // ...
  }
}
```

Follow these patterns from existing templates:

- One stack per resource group (network, IAM, security group, compute, etc.).
- Use the `naming()` function for all resource names.
- Access configuration values through `props.config`.
- Avoid cross-stack references where possible. If needed, use SSM Parameter Store or pass values through the entry point.

## Step 7: Create bin/app.ts

Wire everything together in the entry point.

```typescript
#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { devConfig } from '../config/dev';
import { prodConfig } from '../config/prod';
import { EnvironmentConfig } from '../config/types';
import { NetworkStack } from '../lib/network';

const app = new cdk.App();
const envName = app.node.tryGetContext('env') as string | undefined;

function createStacks(config: EnvironmentConfig): void {
  const sys = 'myproject';
  const prefix = config.envType;
  const env = { account: config.account, region: config.region };

  new NetworkStack(app, `${sys}-${prefix}-network`, { config, env });
  // Add more stacks here
}

if (envName === 'dev' || !envName) {
  createStacks(devConfig);
}
if (envName === 'prod' || !envName) {
  createStacks(prodConfig);
}

app.synth();
```

## Step 8: Create tests

Create snapshot or assertion tests under `tests/unit/`.

```typescript
// tests/unit/stacks.test.ts
import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { devConfig } from '../../config/dev';
import { NetworkStack } from '../../lib/network';

describe('NetworkStack', () => {
  test('snapshot', () => {
    const app = new cdk.App();
    const stack = new NetworkStack(app, 'TestNetwork', {
      config: devConfig,
      env: { account: '123456789012', region: 'ap-northeast-1' },
    });

    const template = Template.fromStack(stack);
    expect(template.toJSON()).toMatchSnapshot();
  });
});
```

## Step 9: Verify

Run the following checks to ensure everything works.

### TypeScript compilation

```bash
npx tsc --noEmit
```

### Tests

```bash
npm test
```

### Synthesize

```bash
npx cdk synth -c env=dev
```

If all three pass, your template is ready. The final directory structure should look like this:

```text
cdk-my-new-template/
├── bin/
│   └── app.ts
├── config/
│   ├── types.ts
│   ├── naming.ts
│   ├── dev.ts
│   └── prod.ts
├── lib/
│   └── network.ts
├── tests/
│   └── unit/
│       └── stacks.test.ts
├── cdk.json
├── jest.config.js
├── package.json
└── tsconfig.json
```

> [!TIP]
> Reference existing templates for patterns specific to your use case. For example:
>
> - **`cdk-alb-fargate`** -- ALB + ECS Fargate pattern
> - **`cdk-rds-aurora`** -- Aurora cluster with VPC
> - **`cdk-cloudfront-s3`** -- CloudFront distribution with S3 origin
> - **`cdk-api-gateway-lambda`** -- API Gateway + Lambda
