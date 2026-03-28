# Configuration Reference

全テンプレートで共通する設定パターンと、主要テンプレートの設定パラメータ一覧。

## EnvironmentConfig インターフェース

各テンプレートは `config/types.ts` に `EnvironmentConfig` インターフェースを定義する。全テンプレートで以下の共通フィールドを持つ。

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `envType` | `'dev' \| 'prod'` | Yes | 環境識別子。命名規則・条件分岐に使用 |
| `account` | `string` | Yes | AWS アカウント ID |
| `region` | `string` | Yes | AWS リージョン（例: `ap-northeast-1`） |

### PLACEHOLDER パターン

`account` フィールドの初期値は `'PLACEHOLDER'` に設定されている。デプロイ前に実際の AWS アカウント ID へ置き換える必要がある。

```typescript
export const devConfig: EnvironmentConfig = {
  envType: 'dev',
  account: 'PLACEHOLDER',  // デプロイ前に実際のアカウント ID に置換
  region: 'ap-northeast-1',
  // ...
};
```

> [!IMPORTANT]
> `PLACEHOLDER` のままデプロイすると `cdk synth` / `cdk deploy` が失敗する。

## Network 設定パラメータ

ネットワークリソースを含むテンプレートで使用される設定項目。

| フィールド | 型 | dev 既定値 | prod 既定値 | 説明 |
|---|---|---|---|---|
| `vpcCidrBlock` | `string` | `10.0.0.0/16` | `10.0.0.0/16` | VPC の CIDR ブロック |
| `subnetPublicCidrBlock1a` | `string` | `10.0.1.0/24` | `10.0.1.0/24` | パブリックサブネット 1a の CIDR |
| `subnetPublicCidrBlock1c` | `string` | `10.0.2.0/24` | `10.0.2.0/24` | パブリックサブネット 1c の CIDR |
| `subnetPrivateCidrBlock1a` | `string` | `10.0.10.0/24` | `10.0.10.0/24` | プライベートサブネット 1a の CIDR |
| `subnetPrivateCidrBlock1c` | `string` | `10.0.20.0/24` | `10.0.20.0/24` | プライベートサブネット 1c の CIDR |
| `isCreateNatGateway` | `boolean` | `false` | `true` | NAT Gateway を作成するか。`true` の場合 AZ ごとに EIP + NAT Gateway を作成 |
| `isEnabledVpcFlowLog` | `boolean` | `true` | `true` | VPC Flow Log を有効にするか |

### Network 設定を使用するテンプレート

- `cdk-alb-fargate`
- `cdk-alb-windows`
- `cdk-ec2-bastion-rockylinux`
- `cdk-ecs-bastion`
- `cdk-eks`
- `cdk-elasticache-serverless`
- `cdk-networkfirewall`
- `cdk-privatelink`
- `cdk-rds-aurora`
- `cdk-transitgateway-crossaccount`

## ECR 設定パラメータ

ECR リポジトリを含むテンプレートで使用される設定項目。

| フィールド | 型 | dev 既定値 | prod 既定値 | 説明 |
|---|---|---|---|---|
| `ecrImageTagMutability` | `'MUTABLE' \| 'IMMUTABLE'` | `MUTABLE` | `IMMUTABLE` | イメージタグの変更可否 |
| `ecrEmptyOnDelete` | `boolean` | `true` | `false` | スタック削除時にリポジトリ内イメージも削除するか |
| `ecrMaxImageCount` | `number` | `5` | `10` | ライフサイクルポリシーで保持するイメージの最大数 |

## ECS 設定パラメータ

ECS Fargate サービスを含むテンプレートで使用される設定項目。

| フィールド | 型 | dev 既定値 | prod 既定値 | 説明 |
|---|---|---|---|---|
| `ecsCpu` | `string` | `256` | `512` | タスク定義の CPU ユニット |
| `ecsMemory` | `string` | `512` | `1024` | タスク定義のメモリ（MiB） |
| `ecsDesiredCount` | `number` | `1` | `2` | サービスの希望タスク数 |
| `assignPublicIp` | `'ENABLED' \| 'DISABLED'` | `DISABLED` | `DISABLED` | タスクへのパブリック IP 割り当て |
| `ecsContainerPort` | `number` | `80` | `80` | コンテナがリッスンするポート番号 |
| `ecsImageTag` | `string` | `latest` | `latest` | デプロイするコンテナイメージのタグ |

## naming.ts パターン

### 物理名の構築規則

各テンプレートの `config/naming.ts` は、環境に応じた物理名を生成する関数 `naming(envType)` をエクスポートする。

命名パターン: **`{sys}-{envType}-{resource-type}`**

```typescript
const SYS = 'template';

export function naming(envType: EnvType) {
  const p = `${SYS}-${envType}`;
  return {
    sys: SYS,
    prefix: p,
    vpcName: `${p}-vpc`,              // template-dev-vpc
    clusterName: `${p}-ecs-cluster`,  // template-dev-ecs-cluster
    // ...
  };
}
```

| 要素 | 説明 | 例 |
|---|---|---|
| `SYS` | システム識別子。テンプレート利用時にプロジェクト名に変更する | `template` |
| `envType` | 環境識別子 | `dev`, `prod` |
| `p`（prefix） | `{SYS}-{envType}` の結合 | `template-dev` |

### クロススタック参照

スタック間のリソース参照には、`naming.ts` の物理名を使った以下の方法を用いる。Props によるリソース受け渡しは行わない。

| 方法 | 用途 | 例 |
|---|---|---|
| `fromLookup` | VPC、SecurityGroup など既存リソースの参照 | `Vpc.fromLookup(this, 'VpcLookup', { tags: { Name: n.vpcName } })` |
| `Fn.importValue` | CloudFormation Export 値の参照 | `Fn.importValue(n.someExportName)` |
| ARN 組み立て | IAM Role など ARN で参照可能なリソース | `arn:aws:iam::${account}:role/${n.roleName}` |

> [!NOTE]
> `fromLookup` は `cdk synth` 時に AWS API を呼び出すため、対象リソースが事前にデプロイ済みである必要がある。

## 環境ファイル

各テンプレートは `config/dev.ts` と `config/prod.ts` を持つ。両ファイルとも同一の `EnvironmentConfig` インターフェースを実装する。

### dev と prod の典型的な差分

| 観点 | dev | prod |
|---|---|---|
| NAT Gateway | 作成しない（コスト削減） | 作成する |
| ECR タグ変更 | `MUTABLE`（開発の柔軟性） | `IMMUTABLE`（リリース安全性） |
| ECR 削除時 | イメージも削除 | イメージを保持 |
| ECR 保持数 | 少数（5） | 多数（10） |
| ECS CPU/メモリ | 最小構成（256/512） | 本番構成（512/1024） |
| ECS タスク数 | 1 | 2（冗長化） |
| ACM/カスタムドメイン | 未設定（`undefined`） | 設定済み |
