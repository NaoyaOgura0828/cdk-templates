# How to Customize a Template

This guide explains how to modify an existing template to match your requirements.

All examples use `cdk-ec2-bastion-rockylinux` but the patterns apply to every template.

## Change AWS account and region

Edit the environment config file (`config/dev.ts` or `config/prod.ts`) and update the `account` and `region` fields.

```typescript
export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: '123456789012',    // Your AWS account ID
  region: 'us-west-2',        // Target region
  // ...
};
```

> [!IMPORTANT]
> If you change the region, ensure your account is bootstrapped for CDK in that region:
>
> ```bash
> npx cdk bootstrap aws://123456789012/us-west-2
> ```

## Modify environment-specific values

Each environment has its own config file under `config/`. Edit the values to match your requirements.

**`config/dev.ts`** -- development environment:

```typescript
export const devConfig: EnvironmentConfig = {
  // ...
  vpcCidrBlock: '10.0.0.0/16',
  instanceType: 't3.small',
  isCreateNatGateway: false,        // Save costs in dev
  isDisableApiTermination: false,   // Allow easy teardown
  // ...
};
```

**`config/prod.ts`** -- production environment:

```typescript
export const prodConfig: EnvironmentConfig = {
  // ...
  vpcCidrBlock: '10.1.0.0/16',
  instanceType: 't3.small',
  isCreateNatGateway: true,         // Required for private subnet egress
  isDisableApiTermination: true,    // Protect against accidental termination
  metadataHttpTokens: 'required',   // Enforce IMDSv2
  // ...
};
```

After editing, verify the changes compile and synthesize correctly:

```bash
npm test
npx cdk diff -c env=dev --all
```

## Add a new environment

Follow these steps to add a `staging` environment.

### 1. Add the environment type

Edit `config/types.ts` to add `'stg'` to the `EnvType` union:

```typescript
export type EnvType = 'dev' | 'stg' | 'prod';
```

### 2. Create the config file

Create `config/stg.ts` with values appropriate for staging:

```typescript
import { EnvironmentConfig } from './types';

export const stgConfig: EnvironmentConfig = {
  envType: 'stg',
  account: '123456789012',
  region: 'ap-northeast-1',

  // Network
  vpcCidrBlock: '10.2.0.0/16',
  subnetPublicCidrBlock1a: '10.2.1.0/24',
  subnetPublicCidrBlock1d: '10.2.2.0/24',
  subnetPrivateCidrBlock1a: '10.2.10.0/24',
  subnetPrivateCidrBlock1d: '10.2.20.0/24',
  isCreateNatGateway: true,
  isEnabledVpcFlowLog: true,

  // Use the same values as prod for other fields, or customize as needed
  // ...
};
```

### 3. Register the config in the entry point

Edit `bin/app.ts` to import and use the new config:

```typescript
import { stgConfig } from '../config/stg';

// Add after the existing if blocks:
if (envName === 'stg' || !envName) {
  createStacks(stgConfig);
}
```

### 4. Deploy

```bash
npx cdk deploy -c env=stg --all
```

## Add new config parameters

To add a new parameter that varies per environment:

### 1. Add the field to the interface

Edit `config/types.ts`:

```typescript
export interface EnvironmentConfig {
  // ... existing fields ...

  // New parameter
  readonly isEnableBackup: boolean;
}
```

### 2. Set values in each environment config

Edit `config/dev.ts`:

```typescript
isEnableBackup: false,
```

Edit `config/prod.ts`:

```typescript
isEnableBackup: true,
```

### 3. Use the parameter in a stack

```typescript
if (props.config.isEnableBackup) {
  // Create backup resources
}
```

## Toggle optional features

Several templates include boolean flags to enable or disable features. Edit the relevant config file to toggle them.

### NAT Gateway

Controls whether NAT Gateways are created for private subnet internet access.

```typescript
isCreateNatGateway: false,  // No NAT Gateway (saves ~$32/month per gateway)
isCreateNatGateway: true,   // Create NAT Gateways for private subnet egress
```

> [!WARNING]
> NAT Gateway incurs charges even when idle. Keep this `false` in development environments unless private subnet egress is required.

### VPC Flow Logs

Controls whether VPC Flow Logs are enabled for network traffic monitoring.

```typescript
isEnabledVpcFlowLog: true,   // Enable flow logs to CloudWatch Logs
isEnabledVpcFlowLog: false,  // Disable flow logs
```

### Termination protection

Prevents accidental EC2 instance termination.

```typescript
isDisableApiTermination: false,  // Allow termination (dev)
isDisableApiTermination: true,   // Block termination (prod)
```

### IMDSv2 enforcement

Controls whether the instance metadata service requires token-based access.

```typescript
metadataHttpTokens: 'optional',   // Allow IMDSv1 and IMDSv2
metadataHttpTokens: 'required',   // Enforce IMDSv2 only (recommended for prod)
```

## Modify resource names

Resource names are centralized in `config/naming.ts`. The naming function generates names using the pattern `{system}-{envType}-{resource}`.

To change the system prefix, edit the `SYS` constant:

```typescript
const SYS = 'myproject';  // Changes all resource names from template-* to myproject-*
```

To change an individual resource name, edit the corresponding property:

```typescript
export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    // ...
    ec2BastionName: `${p}-bastion`,  // Changed from `${p}-ec2-bastion`
    // ...
  };
}
```

After renaming, synthesize and diff to confirm:

```bash
npx cdk diff -c env=dev --all
```

> [!CAUTION]
> Changing resource names on already-deployed stacks may cause resource replacement (delete + create). Always run `cdk diff` to check the impact before deploying.
