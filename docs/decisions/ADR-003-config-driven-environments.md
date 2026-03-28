# ADR-003: TypeScript Config Files over CloudFormation Parameters

## Status

Accepted

## Context

環境ごとの設定値（アカウント ID、CIDR、リソースサイズ等）を管理する方法として複数の選択肢がある。

CloudFormation の `Parameters` はデプロイ時に値を解決するため、以下の制約がある。

- `cdk synth` 時点ではパラメータ値が確定せず、合成されたテンプレートの正確な検証ができない
- TypeScript の型チェックや IDE サポートが効かない
- 条件分岐（`Conditions`）が必要な場合、CloudFormation の `Fn::If` を使う必要があり可読性が低下する
- テンプレート内で TypeScript の制御構文（`if`、`map` 等）が使えない

本プロジェクトでは環境ごとに異なる設定値が多く（NAT Gateway の有無、ECS のリソースサイズ、ECR のライフサイクルポリシー等）、型安全に管理する必要がある。

## Decision

環境固有の設定値は TypeScript の設定ファイル（`config/dev.ts`、`config/prod.ts`）で管理する。共通のインターフェース `EnvironmentConfig` を `config/types.ts` に定義し、全設定ファイルがこのインターフェースを実装する。

```text
config/
├── types.ts   # EnvironmentConfig インターフェース定義
├── naming.ts  # 物理名生成関数
├── dev.ts     # dev 環境の設定値
└── prod.ts    # prod 環境の設定値
```

環境の切り替えは CDK コンテキストパラメータ `-c env=dev|prod` で行う。

```typescript
const app = new cdk.App();
const envName = app.node.tryGetContext('env') as string | undefined;

if (envName === 'dev' || !envName) {
  createStacks(devConfig);
}
if (envName === 'prod' || !envName) {
  createStacks(prodConfig);
}
```

## Alternatives Considered

### CloudFormation Parameters

CDK の `CfnParameter` を使用し、デプロイ時に値を渡す。

- 利点: デプロイ時に値を変更でき、コード変更不要
- 欠点: 型安全性がない。`cdk synth` 時に値が確定しないためテンプレート検証が不完全。条件分岐が `Fn::If` になり可読性が低下

### SSM Parameter Store at Synth Time

`ssm.StringParameter.valueFromLookup` で SSM から値を取得する。

- 利点: 設定値をコードリポジトリの外で管理できる
- 欠点: `cdk synth` 時に AWS API 呼び出しが必要。型安全性がない。SSM パラメータの管理が別途必要

### dotenv

`.env` ファイルで環境変数として設定値を管理する。

- 利点: 広く使われたパターン。コードと設定の分離
- 欠点: 型安全性がない。文字列のみ。複雑な構造（ネストやユニオン型）が表現できない。`.env` ファイルの管理が別途必要

### CDK Context Values

`cdk.json` の `context` に設定値を記述する。

- 利点: CDK 標準の設定管理方法
- 欠点: JSON のため型チェックが効かない。コメントが書けない。`cdk.json` はキャッシュファイルとしても使われるため管理が煩雑

## Consequences

### 利点

- TypeScript の型システムにより、設定値の型不一致やフィールドの欠落がコンパイル時に検出される
- IDE のオートコンプリートにより設定ミスを防止できる
- `cdk synth` 時点で全設定値が確定するため、生成されたテンプレートの完全な検証が可能
- TypeScript の制御構文（`if`、三項演算子等）を自然に使用できる
- `EnvironmentConfig` インターフェースの変更時に、全環境ファイルの更新漏れがコンパイルエラーで検出される

### 欠点

- 設定値の変更にコード変更とコミットが必要（デプロイ時パラメータのような動的変更ができない）
- 環境の追加時に新しい設定ファイルの作成が必要
- 機密情報（アカウント ID 等）がリポジトリに含まれるため、リポジトリのアクセス管理に注意が必要
