# Architecture

## System Purpose

CDK Templates は、AWS CDK v2 (TypeScript) によるインフラストラクチャ定義のテンプレート集である。
CloudFormation テンプレートからの移行パターンと、新規構築向けのベストプラクティス構成を提供する。

各テンプレートは独立して利用可能で、プロジェクト固有の要件に合わせて `config/` を編集するだけで適用できる設計を採用している。

## Design Philosophy

- **Copy & Own**: テンプレートをコピーし、自プロジェクトのリポジトリで独立管理する
- **Config-driven**: 環境差異はすべて `config/` で吸収し、スタック定義を環境非依存に保つ
- **Stack Independence**: スタック間の結合を排除し、個別デプロイ・個別ロールバックを可能にする
- **TypeScript-first**: CFn の Conditions/Parameters ではなく TypeScript の制御構文で分岐する

## Context Diagram

テンプレートを利用する全体像を以下に示す。

```mermaid
flowchart TB
    Dev[Developer] -->|copies & customizes| Templates[CDK Templates Repository]
    Templates -->|cdk synth| CFn[CloudFormation Templates]
    CFn -->|cdk deploy| AWS[AWS Account]
    Dev -->|edits| Config[config/dev.ts, prod.ts]
    Config --> Templates
```

Developer がテンプレートをコピーし、`config/` を編集して `cdk synth` / `cdk deploy` を実行する。テンプレート自体はライブラリではなく、コピー元として利用する。

## Template Internal Structure

各テンプレートは共通の内部構成に従う。

```mermaid
flowchart TB
    Entry["bin/app.ts<br/>(entry point)"] -->|reads -c env| ConfigLoader["config/dev.ts or prod.ts"]
    ConfigLoader -->|typed config| Types["config/types.ts"]
    Entry -->|instantiates| Stack1["lib/network.ts"]
    Entry -->|instantiates| Stack2["lib/iamRole.ts"]
    Entry -->|instantiates| Stack3["lib/...other stacks"]
    Naming["config/naming.ts"] -.->|physical names| Stack1
    Naming -.->|physical names| Stack2
    Naming -.->|physical names| Stack3
    Stack1 -->|deploys to| AWS["AWS Account"]
    Stack2 -->|deploys to| AWS
    Stack3 -->|deploys to| AWS
```

1. `bin/app.ts` が `-c env=dev|prod` コンテキストを読み取り、対応する設定ファイルをロードする
2. 設定は `config/types.ts` で型定義され、型安全に参照される
3. 各スタック (`lib/*.ts`) が独立してインスタンス化される
4. リソース物理名は `config/naming.ts` で一元管理される

## Stack Independence Principle

テンプレート内の各スタックはクロススタック参照 (`Fn::ImportValue` / `CfnOutput`) を使用しない。

```mermaid
flowchart LR
    subgraph "Anti-pattern (Cross-stack reference)"
        A1[Network Stack] -->|CfnOutput| A2[App Stack]
    end
    subgraph "CDK Templates pattern"
        B1[Network Stack] -->|naming.ts で物理名決定| NR[(AWS Resource)]
        B2[App Stack] -->|fromLookup で物理名参照| NR
    end
```

この設計により以下を実現する。

- スタック単位の独立デプロイ・ロールバック
- デプロイ順序の依存排除
- CFn スタック削除時の参照ロック回避

### naming.ts + fromLookup パターン

リソース間参照の具体的な流れを以下に示す。

1. **naming.ts** が環境名・プロジェクト名からリソース物理名を生成する
2. **作成側スタック** が `naming.ts` の物理名でリソースを作成する
3. **参照側スタック** が同じ `naming.ts` の物理名で `fromLookup` / `fromXxxName` により既存リソースを参照する

これにより CFn レベルの依存関係を発生させずにスタック間でリソースを共有できる。

## Config-driven Environment Management

環境ごとの差異は `config/` ディレクトリで管理する。

```mermaid
flowchart LR
    subgraph "config/"
        Types["types.ts<br/>(型定義)"]
        Dev["dev.ts<br/>(dev 環境値)"]
        Prod["prod.ts<br/>(prod 環境値)"]
        Naming["naming.ts<br/>(物理名生成)"]
    end
    Dev -->|implements| Types
    Prod -->|implements| Types
    Naming -->|uses| Types
```

- `types.ts`: 全設定パラメータの型を定義する。新しいパラメータを追加する際は型定義から開始する
- `dev.ts` / `prod.ts`: 環境固有の値を設定する。型定義により設定漏れをコンパイル時に検出する
- `naming.ts`: リソース物理名の生成ロジックを一元管理する。命名規則の変更はこのファイルのみで完結する

> [!TIP]
> 新しい環境 (staging 等) を追加する場合は、`types.ts` の型に従って新しい設定ファイルを作成し、`bin/app.ts` の環境分岐に追加する。

## Shared Patterns Across Templates

全テンプレートに共通するパターンを以下にまとめる。

| Pattern | Implementation | Purpose |
|---|---|---|
| Config-driven | `config/types.ts` + `config/{env}.ts` | 環境差異の型安全な管理 |
| Physical name management | `config/naming.ts` | クロススタック参照の排除 |
| IAM Role separation | `lib/iamRole.ts` | 権限定義の一元管理 |
| KMS encryption | `lib/kms.ts` | 保存データの暗号化 |
| Network isolation | `lib/network.ts` | VPC/Subnet の標準構成 |
| Security Group rules | `lib/securityGroup.ts` | 通信制御の明示的定義 |

## Related Documents

- [Template Reference](reference/templates.md) - 全テンプレートの詳細仕様
