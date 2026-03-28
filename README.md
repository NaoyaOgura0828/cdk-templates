# CDK Templates

AWS CDK v2 (TypeScript) のプロダクションレディなインフラテンプレート集。
CloudFormation からの移行パターン、コンピューティング基盤、CI/CD、セキュリティ、ネットワーク、運用監視まで 24 テンプレートを収録する。

## Features

- **スタック独立設計**: クロススタック参照を排除し、`naming.ts` + `fromLookup` で物理名ベース参照
- **型安全な設定管理**: 全パラメータを `config/types.ts` で型定義、dev/prod を分離
- **合成時決定**: CFn の Conditions/Parameters ではなく TypeScript の条件分岐で制御
- **テスト付き**: 全テンプレートにユニットテストを同梱
- **コピー即利用**: `config/` を編集するだけで自プロジェクトに適用可能

## Quick Start

```bash
cd cdk-alb-fargate
npm install
npm test
npx cdk synth -c env=dev
npx cdk deploy -c env=dev --all
```

> [!IMPORTANT]
> デプロイ前に `config/dev.ts` の `account` と `region` を実際の値に変更すること。

## Template Catalog

### CFn Migration

| Template | Description |
|---|---|
| `cdk-alb-windows` | ALB + Windows ASG + Bastion 構成 |
| `cdk-cicd-lambda` | Lambda コンテナの CI/CD パイプライン |
| `cdk-ec2-bastion-rockylinux` | Rocky Linux 踏み台サーバー |
| `cdk-ecs-bastion` | ECS Fargate 踏み台 |
| `cdk-eks` | EKS クラスター + Addons + Fargate Profile |
| `cdk-elasticache-serverless` | ElastiCache Serverless Redis |
| `cdk-networkfirewall` | Network Firewall + AWS Managed Rules |
| `cdk-ses` | SES メール送信 + Route53 検証 |
| `cdk-transitgateway-crossaccount` | Transit Gateway クロスアカウント接続 |

### Compute / Application

| Template | Description |
|---|---|
| `cdk-alb-fargate` | ALB + ECS Fargate Web アプリケーション |
| `cdk-api-gateway-lambda` | API Gateway + Lambda サーバーレス REST API |
| `cdk-cloudfront-s3` | CloudFront + S3 静的サイト配信 (SPA) |
| `cdk-rds-aurora` | Aurora Serverless v2 PostgreSQL |
| `cdk-opensearch-serverless` | OpenSearch Serverless コレクション |
| `cdk-cognito` | Cognito 認証基盤 + Lambda Triggers |
| `cdk-stepfunctions` | Step Functions ワークフロー + Lambda + SQS/SNS |
| `cdk-s3-eventdriven` | S3 イベント駆動パイプライン |

### CI/CD

| Template | Description |
|---|---|
| `cdk-cicd-ecs` | ECS Blue/Green デプロイパイプライン |

### Security

| Template | Description |
|---|---|
| `cdk-waf-cloudfront` | WAF v2 ルールセット + ログ記録 |
| `cdk-guardduty-securityhub` | GuardDuty + Security Hub セキュリティベースライン |

### Network

| Template | Description |
|---|---|
| `cdk-privatelink` | VPC エンドポイント一括作成 (Gateway/Interface 14 種) |

### Operations

| Template | Description |
|---|---|
| `cdk-monitoring` | CloudWatch Alarms + Dashboard + SNS 通知 |
| `cdk-backup` | AWS Backup Vault + Plan + Selection |
| `cdk-transfer-family` | Transfer Family SFTP サーバー |

Details: [docs/reference/templates.md](docs/reference/templates.md)

## Project Structure

```text
cdk-templates/
├── cdk-xxx/                # Each template directory
│   ├── bin/app.ts          # Entry point (-c env=dev|prod)
│   ├── lib/                # Stack definitions
│   ├── config/
│   │   ├── types.ts        # Environment config type definitions
│   │   ├── naming.ts       # Resource physical name management
│   │   ├── dev.ts          # dev environment config
│   │   └── prod.ts         # prod environment config
│   ├── tests/unit/         # Unit tests
│   ├── cdk.json
│   └── package.json
└── docs/                   # Documentation
```

## Documentation

- [Architecture](docs/architecture.md) - Design philosophy, patterns, diagrams
- [Template Reference](docs/reference/templates.md) - Comprehensive catalog of all templates

## License

MIT
