# How to Deploy a Template

This guide covers common deployment tasks for any template in this repository.

## Single environment deploy

Deploy all stacks for a specific environment by passing the `env` context parameter.

```bash
cd cdk-ec2-bastion-rockylinux
npx cdk deploy -c env=dev --all
```

Replace `dev` with the target environment name (e.g., `prod`).

## Deploy a specific stack only

Use the `--exclusively` flag to deploy a single stack without deploying its dependencies.

First, list available stacks to find the exact stack name:

```bash
npx cdk list -c env=dev
```

Example output:

```text
template-dev-iam-role
template-dev-network
template-dev-kms
template-dev-securitygroup
template-dev-ec2-bastion
```

Deploy only the target stack:

```bash
npx cdk deploy template-dev-ec2-bastion -c env=dev --exclusively
```

> [!NOTE]
> Using `--exclusively` skips dependency stacks. If a dependency stack has not been deployed yet, the deployment will fail. Use this flag only when dependent stacks are already in place.

## Deploy to production

> [!WARNING]
> Production deployments should always be preceded by a `cdk diff` review. Verify every change before applying.

### 1. Review changes

```bash
npx cdk diff -c env=prod --all
```

### 2. Deploy with manual approval

CDK prompts for approval when security-related changes are detected. For production, always review the changeset carefully.

```bash
npx cdk deploy -c env=prod --all --require-approval broadening
```

The `--require-approval broadening` flag prompts for confirmation when IAM or security group changes broaden access. Other valid values are `never` and `any-change`.

### 3. Enable termination protection

In the production config (`config/prod.ts`), set `isDisableApiTermination` to `true` to prevent accidental instance termination:

```typescript
isDisableApiTermination: true,
```

Termination protection for CloudFormation stacks can be enabled by adding the following to the stack constructor in `lib/`:

```typescript
new MyStack(app, stackName, {
  terminationProtection: true,
  // ...
});
```

## View synthesized template

Synthesize CloudFormation templates without deploying to inspect the generated resources.

Output all stacks to stdout:

```bash
npx cdk synth -c env=dev
```

Output a specific stack:

```bash
npx cdk synth template-dev-network -c env=dev
```

Save the output to a file for review:

```bash
npx cdk synth template-dev-network -c env=dev > template-dev-network.yaml
```

## Compare changes before deploy

Use `cdk diff` to see what will change between the current deployed state and the local code.

Compare all stacks:

```bash
npx cdk diff -c env=dev --all
```

Compare a specific stack:

```bash
npx cdk diff template-dev-network -c env=dev
```

The diff output shows resources to be added (`[+]`), removed (`[-]`), and modified (`[~]`).

## Rollback / Destroy

### Destroy all stacks in an environment

> [!CAUTION]
> This operation permanently deletes all AWS resources managed by the stacks. Data stored in these resources (EBS volumes, logs, etc.) will be lost. This action cannot be undone.

```bash
npx cdk destroy -c env=dev --all
```

Type `y` when prompted for each stack.

### Destroy a specific stack

```bash
npx cdk destroy template-dev-ec2-bastion -c env=dev
```

> [!CAUTION]
> Destroying a stack that other stacks depend on will fail. Destroy stacks in reverse dependency order, or use `--all` to let CDK handle ordering.

### Rollback a failed deployment

If a deployment fails midway, CloudFormation automatically rolls back the stack to its previous state. Check the rollback status in the AWS Console under **CloudFormation > Stacks > Events**.

If automatic rollback is disabled or a stack is stuck in `UPDATE_ROLLBACK_FAILED`, use the AWS Console or CLI to continue the rollback:

```bash
aws cloudformation continue-update-rollback --stack-name template-dev-ec2-bastion
```
