# ADR-001: Stack Independence via Physical Name References

## Status

Accepted

## Context

AWS CDK では、あるスタックのリソースを別スタックの Props に渡すと、CloudFormation の `Outputs` / `Fn::ImportValue` が自動生成される。この仕組みには以下の問題がある。

- **デプロイ順序の強制**: 参照元スタックが先にデプロイされている必要があり、参照先スタックの変更時にも参照元の更新が必要になる場合がある
- **循環参照のリスク**: スタック間の Props 受け渡しが複雑化すると、循環依存が発生しうる
- **ロールバックの困難**: Export 値を使用中のスタックがある場合、Export 元のスタックを更新・削除できない（`Export ... cannot be updated as it is in use`）
- **独立デプロイの不可**: 単一スタックだけを独立してデプロイ・破棄することが困難になる

本プロジェクトは CloudFormation からの移行を前提としており、既存テンプレートではリソース名を明示的に指定し、クロススタック参照には物理名を使用していた。

## Decision

全スタックは Props として `config: EnvironmentConfig` のみを受け取る。スタック間のリソース参照には `config/naming.ts` が生成する物理名を使用し、以下の方法で参照する。

- **`fromLookup`**: VPC、SecurityGroup など、`cdk synth` 時に AWS API で既存リソースを検索する
- **ARN 組み立て**: IAM Role など、アカウント ID とリソース名から ARN を構築する
- **`Fn.importValue`**: CloudFormation Export が必要な場合に限り使用する

```typescript
// スタック Props は config のみ
export interface EcsStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

// 他スタックのリソースは物理名で参照
const n = naming(config.envType);
const vpc = ec2.Vpc.fromLookup(this, 'VpcLookup', {
  tags: { Name: n.vpcName },
});
const executionRoleArn = n.roleArn(this.account, n.ecsTaskExecutionRoleName);
```

## Alternatives Considered

### Props ベースのクロススタック参照（CDK 標準）

スタック間でリソースオブジェクトを Props 経由で受け渡す CDK の標準パターン。CDK が自動的に `Outputs` / `Fn::ImportValue` を生成する。

- 利点: CDK の型安全性を最大限に活用できる
- 欠点: デプロイ順序の強制、Export ロック、循環参照リスク

### SSM Parameter Store

リソースの ARN や ID を SSM Parameter Store に書き込み、他スタックから `ssm.StringParameter.valueFromLookup` で読み取る。

- 利点: スタック間の結合を SSM に限定できる
- 欠点: Parameter の管理が必要、synth 時に AWS API 呼び出しが発生する点は `fromLookup` と同様

### CDK Aspects

Aspects でスタック横断のリソース参照を自動解決する。

- 利点: 宣言的にクロススタック参照を定義できる
- 欠点: 実装が複雑、デバッグが困難、チームの学習コストが高い

## Consequences

### 利点

- 各スタックを独立してデプロイ・更新・削除できる
- スタック間の循環依存が発生しない
- ロールバック時に Export ロックの影響を受けない
- CloudFormation テンプレートからの移行が容易（命名規則が一致するため）

### 欠点

- `naming.ts` の命名規則をスタック間で厳密に統一する必要がある
- 名前の変更はスタック横断で影響するため、`naming.ts` の変更は慎重に行う必要がある
- `fromLookup` は参照先リソースが事前にデプロイ済みでなければ `cdk synth` が失敗する
- CDK の型安全なリソース受け渡し（L2 の属性アクセス等）が利用できない
