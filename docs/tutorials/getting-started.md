# Getting Started with CDK Templates

This tutorial walks you through deploying your first CDK template. By the end, you will have deployed an EC2 bastion host on Rocky Linux and understand the project structure used across all templates.

## Prerequisites

Before starting, ensure you have the following installed and configured.

| Tool | Version | Installation |
|---|---|---|
| Node.js | 18+ | <https://nodejs.org/> |
| AWS CLI | v2 | <https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html> |
| AWS CDK CLI | Latest | `npm install -g aws-cdk` |
| AWS Account | - | With programmatic access configured via `aws configure` |

> [!IMPORTANT]
> Your AWS account must be bootstrapped for CDK before deploying any template. Run the following command once per account/region pair:
>
> ```bash
> npx cdk bootstrap aws://ACCOUNT_ID/REGION
> ```
>
> Replace `ACCOUNT_ID` and `REGION` with your values (e.g., `aws://123456789012/ap-northeast-1`).

## Step 1: Clone the repository

```bash
git clone https://github.com/NaoyaOgura/cdk-templates.git
cd cdk-templates
```

## Step 2: Navigate to the template directory

This tutorial uses `cdk-ec2-bastion-rockylinux` as an example. The same workflow applies to all templates in this repository.

```bash
cd cdk-ec2-bastion-rockylinux
```

## Step 3: Install dependencies

```bash
npm install
```

This installs all required packages including `aws-cdk-lib`, `constructs`, TypeScript, Jest, and their type definitions.

## Step 4: Explore the project structure

Every template follows a consistent directory layout.

```text
cdk-ec2-bastion-rockylinux/
├── bin/
│   └── app.ts            # CDK app entry point - creates stacks per environment
├── config/
│   ├── types.ts          # EnvironmentConfig interface definition
│   ├── naming.ts         # Resource naming convention (prefix-based)
│   ├── dev.ts            # Development environment parameter values
│   └── prod.ts           # Production environment parameter values
├── lib/
│   ├── network.ts        # VPC, subnets, IGW, NAT Gateway, route tables
│   ├── iamRole.ts        # IAM roles and instance profiles
│   ├── kms.ts            # KMS keys for EBS encryption
│   ├── securityGroup.ts  # Security group definitions
│   └── ec2Bastion.ts     # EC2 instance, launch template, EIP
├── tests/
│   └── unit/
│       └── stacks.test.ts  # Snapshot or assertion tests
├── cdk.json              # CDK app configuration
├── package.json          # npm dependencies and scripts
└── tsconfig.json         # TypeScript compiler options
```

Key concepts:

- **`config/types.ts`** defines the `EnvironmentConfig` interface. All environment-specific values are typed here.
- **`config/naming.ts`** centralizes resource names using a `{system}-{env}-{resource}` pattern.
- **`config/dev.ts` and `config/prod.ts`** provide concrete values for each environment.
- **`bin/app.ts`** reads the `-c env=dev` context parameter and instantiates the corresponding stacks.
- **`lib/`** contains one stack per AWS resource group (network, IAM, KMS, etc.).

## Step 5: Edit the configuration

Open `config/dev.ts` and replace the placeholder account ID with your AWS account ID.

```bash
vi config/dev.ts
```

Change the following values:

```typescript
export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: '123456789012',       // Replace with your AWS account ID
  region: 'ap-northeast-1',      // Change if deploying to a different region
  // ...
};
```

> [!WARNING]
> Deploying this template creates AWS resources that incur costs. The `t3.small` EC2 instance, EBS volume, Elastic IP, and optional NAT Gateway all have associated charges. Be sure to destroy resources when you are done (Step 10).

## Step 6: Run tests

Verify the template compiles and tests pass before deploying.

```bash
npm test
```

This runs Jest against the test files in `tests/unit/`. Tests typically perform snapshot testing to ensure synthesized CloudFormation templates have not changed unexpectedly.

## Step 7: Synthesize the CloudFormation template

Synthesize to verify the CDK app produces valid CloudFormation without actually deploying.

```bash
npx cdk synth -c env=dev
```

This outputs CloudFormation YAML for all stacks in the `dev` environment. Review the output to confirm the resources match your expectations.

## Step 8: Deploy

Deploy all stacks for the dev environment.

```bash
npx cdk deploy -c env=dev --all
```

CDK will show a summary of IAM and security-related changes and prompt for confirmation. Type `y` to proceed.

The deployment creates stacks in the following order based on dependencies:

1. IAM Role
2. Network (VPC, subnets, route tables)
3. KMS
4. Security Group
5. EC2 Bastion

## Step 9: Verify in the AWS Console

After deployment completes, verify the resources in the AWS Management Console.

1. Open the **EC2** console in your target region.
2. Confirm the bastion instance is running with the name `template-dev-ec2-bastion`.
3. Check the **VPC** console to verify the VPC `template-dev-vpc` and associated subnets.
4. Verify the **IAM** console shows the role `template-dev-iam-role-ec2-bastion`.

## Step 10: Clean up

Destroy all deployed resources to stop incurring charges.

```bash
npx cdk destroy -c env=dev --all
```

Type `y` when prompted to confirm deletion of each stack.

> [!WARNING]
> Some resources (e.g., KMS keys with pending deletion, CloudWatch Log Groups) may not be immediately deleted. Check the AWS Console to confirm all resources are removed.

## Next steps

- [How to Deploy a Template](../how-to/deploy.md) -- deploy to multiple environments, compare changes, and roll back.
- [How to Customize a Template](../how-to/customize.md) -- modify configs, add environments, and toggle features.
- [How to Add a New Template](../how-to/add-template.md) -- create your own template following the project conventions.
