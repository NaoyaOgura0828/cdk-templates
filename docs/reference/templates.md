# Template Reference

全 24 テンプレートの詳細カタログ。カテゴリごとに分類し、各テンプレートのスタック構成・設定パラメータ・ユースケースを記載する。

共通アーキテクチャパターンについては [Architecture](../architecture.md) を参照。

---

## CFn Migration

CloudFormation テンプレートから CDK への移行パターン。既存の CFn 構成を CDK に置き換える際のリファレンスとして利用する。

### cdk-alb-windows

ALB 配下に Windows Server の Auto Scaling Group を配置し、Rocky Linux の踏み台サーバーを併設する構成。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| Network | `network.ts` | VPC, Subnets, NAT Gateway, Internet Gateway |
| KMS | `kms.ts` | KMS Key (EBS encryption) |
| IAM Role | `iamRole.ts` | EC2 Instance Profile, SSM role |
| Security Group | `securityGroup.ts` | ALB SG, EC2 SG, Bastion SG |
| ALB | `alb.ts` | Application Load Balancer, Target Group, Listener |
| Launch Template ASG | `launchTemplateAsg.ts` | Launch Template, Auto Scaling Group (Windows) |
| EC2 Bastion | `ec2Bastion.ts` | EC2 Instance (Rocky Linux), EIP |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| vpcCidr | string | VPC CIDR block |
| instanceType | string | Windows EC2 instance type |
| asgMinCapacity | number | ASG minimum capacity |
| asgMaxCapacity | number | ASG maximum capacity |
| bastionInstanceType | string | Bastion EC2 instance type |

**Use Case**: Windows ベースの Web アプリケーションを ALB + ASG で可用性を確保しつつ、踏み台サーバー経由で管理する構成。CFn で構築済みの Windows 環境を CDK に移行する際に使用する。

---

### cdk-cicd-lambda

Lambda コンテナイメージの CI/CD パイプライン。ECR へのプッシュをトリガーに CodePipeline が Lambda をデプロイする。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| S3 | `s3.ts` | Artifact Bucket |
| ECR | `ecr.ts` | ECR Repository |
| IAM Role | `iamRole.ts` | CodeBuild role, CodePipeline role, Lambda execution role |
| Lambda | `lambda.ts` | Lambda Function (container image) |
| CI/CD | `cicd.ts` | CodeBuild Project, CodePipeline, EventBridge Rule |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| lambdaMemorySize | number | Lambda memory allocation (MB) |
| lambdaTimeout | number | Lambda timeout (seconds) |
| buildComputeType | string | CodeBuild compute type |
| repositoryName | string | ECR repository name |

**Use Case**: Lambda コンテナイメージの自動ビルド・デプロイパイプラインを構築する場合。ECR push イベント駆動で Lambda を更新する CI/CD が必要な場合に使用する。

---

### cdk-ec2-bastion-rockylinux

Rocky Linux ベースの EC2 踏み台サーバー。SSM Session Manager によるセキュアなアクセスを提供する。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| Network | `network.ts` | VPC, Subnets, NAT Gateway |
| KMS | `kms.ts` | KMS Key (EBS encryption) |
| IAM Role | `iamRole.ts` | EC2 Instance Profile, SSM role |
| Security Group | `securityGroup.ts` | Bastion SG |
| EC2 Bastion | `ec2Bastion.ts` | EC2 Instance (Rocky Linux), EIP |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| vpcCidr | string | VPC CIDR block |
| instanceType | string | EC2 instance type |
| volumeSize | number | EBS volume size (GiB) |

**Use Case**: プライベートサブネット内のリソースへアクセスするための踏み台サーバーが必要な場合。SSH ではなく SSM Session Manager を使用するセキュアな構成。

---

### cdk-ecs-bastion

ECS Fargate ベースの踏み台コンテナ。Route53 による DNS 登録を含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| Network | `network.ts` | VPC, Subnets, NAT Gateway |
| ECR | `ecr.ts` | ECR Repository |
| IAM Role | `iamRole.ts` | ECS Task Execution Role, Task Role |
| Security Group | `securityGroup.ts` | ECS Service SG |
| ECS | `ecs.ts` | ECS Cluster, Fargate Service, Task Definition |
| Route53 | `route53.ts` | Hosted Zone, A Record |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| vpcCidr | string | VPC CIDR block |
| cpu | number | Fargate task CPU units |
| memoryLimitMiB | number | Fargate task memory (MiB) |
| domainName | string | Route53 domain name |

**Use Case**: 常時稼働の EC2 踏み台の代わりに、コンテナベースの踏み台を利用してコスト最適化する場合。Fargate Spot と組み合わせてさらにコスト削減可能。

---

### cdk-eks

EKS クラスターと関連コンポーネント。Addons、Fargate Profile、KMS 暗号化を含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| Network | `network.ts` | VPC, Subnets, NAT Gateway |
| KMS | `kms.ts` | KMS Key (Secrets encryption) |
| IAM Role | `iamRole.ts` | Cluster Role, Node Role, IRSA |
| EKS | `eks.ts` | EKS Cluster, Addons, Fargate Profile |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| vpcCidr | string | VPC CIDR block |
| clusterVersion | string | EKS Kubernetes version |
| fargateNamespaces | string[] | Fargate Profile target namespaces |

**Use Case**: Kubernetes ワークロードを AWS 上で運用する場合。Fargate Profile によりノード管理不要の構成を構築する。

---

### cdk-elasticache-serverless

ElastiCache Serverless (Redis) の構成。VPC 内にエンドポイントを配置し、KMS で暗号化する。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| Network | `network.ts` | VPC, Subnets |
| KMS | `kms.ts` | KMS Key (encryption at rest) |
| IAM Role | `iamRole.ts` | Application access role |
| Security Group | `securityGroup.ts` | ElastiCache SG |
| ElastiCache | `elastiCache.ts` | ElastiCache Serverless Cache (Redis) |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| vpcCidr | string | VPC CIDR block |
| cacheName | string | Cache name |
| maxDataStorage | number | Maximum data storage (GiB) |
| maxEcpuPerSecond | number | Maximum ECPU per second |

**Use Case**: サーバーレスで Redis キャッシュを利用する場合。容量・スループットの自動スケーリングにより運用負荷を低減する。

---

### cdk-networkfirewall

AWS Network Firewall を VPC に統合する構成。AWS Managed Rules による脅威防御を含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| Network | `network.ts` | VPC, Subnets (Firewall subnet included) |
| IAM Role | `iamRole.ts` | Firewall logging role |
| CloudWatch Logs | `cloudWatchLogs.ts` | Log Group (Alert/Flow logs) |
| Network Firewall | `networkFirewall.ts` | Firewall, Firewall Policy, Rule Groups |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| vpcCidr | string | VPC CIDR block |
| firewallSubnetCidrs | string[] | Firewall subnet CIDRs |
| logRetentionDays | number | CloudWatch Logs retention period |

**Use Case**: VPC レベルのネットワークトラフィック検査・フィルタリングが必要な場合。コンプライアンス要件でドメインフィルタリングや IPS/IDS が求められる環境で使用する。

---

### cdk-ses

SES によるメール送信構成。Route53 による DKIM/SPF 検証を含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| Route53 | `route53.ts` | Hosted Zone, DKIM/SPF Records |
| SES | `ses.ts` | Configuration Set, Email Identity |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| domainName | string | Email domain |
| tlsPolicy | string | TLS policy (REQUIRE/OPTIONAL) |

**Use Case**: アプリケーションからのメール送信基盤を構築する場合。DKIM/SPF による送信ドメイン認証を自動設定する。

---

### cdk-transitgateway-crossaccount

Transit Gateway によるクロスアカウント VPC 接続。RAM (Resource Access Manager) によるリソース共有を含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| Network | `network.ts` | VPC, Subnets |
| IAM Role | `iamRole.ts` | Cross-account assume role |
| Transit Gateway | `transitGateway.ts` | Transit Gateway, Route Table |
| Resource Access Manager | `resourceAccessManager.ts` | RAM Resource Share |
| Transit Gateway Attachment | `transitGatewayAttachment.ts` | TGW VPC Attachment |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| vpcCidr | string | VPC CIDR block |
| peerAccountIds | string[] | Peer AWS account IDs |
| transitGatewayAsn | number | TGW BGP ASN |

**Use Case**: マルチアカウント環境で VPC 間通信を Transit Gateway で集約する場合。RAM によるクロスアカウント共有を自動化する。

---

## Compute / Application

アプリケーション実行基盤のテンプレート。Web アプリ、API、データベース、認証など主要なコンピューティングパターンをカバーする。

### cdk-alb-fargate

ALB + ECS Fargate による Web アプリケーション構成。ACM 証明書による HTTPS 対応を含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| Network | `network.ts` | VPC, Subnets, NAT Gateway |
| ACM | `acm.ts` | ACM Certificate |
| ECR | `ecr.ts` | ECR Repository |
| IAM Role | `iamRole.ts` | Task Execution Role, Task Role |
| Security Group | `securityGroup.ts` | ALB SG, ECS SG |
| ALB | `alb.ts` | Application Load Balancer, Target Group, HTTPS Listener |
| ECS | `ecs.ts` | ECS Cluster, Fargate Service, Task Definition |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| vpcCidr | string | VPC CIDR block |
| domainName | string | Domain name for ACM certificate |
| cpu | number | Fargate task CPU units |
| memoryLimitMiB | number | Fargate task memory (MiB) |
| desiredCount | number | ECS service desired count |

**Use Case**: コンテナベースの Web アプリケーションを ALB + Fargate で運用する場合。HTTPS 終端、オートスケーリング、ヘルスチェックを含む標準的な構成。

---

### cdk-api-gateway-lambda

API Gateway + Lambda によるサーバーレス REST API。WAF による保護を含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| IAM Role | `iamRole.ts` | Lambda execution role |
| Lambda | `lambda.ts` | Lambda Function (zip) |
| API Gateway | `apiGateway.ts` | REST API, Resources, Methods, Deployment, Stage |
| WAF | `waf.ts` | WAF WebACL (API Gateway association) |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| lambdaMemorySize | number | Lambda memory allocation (MB) |
| lambdaTimeout | number | Lambda timeout (seconds) |
| stageName | string | API Gateway stage name |
| throttlingRateLimit | number | API throttling rate limit |

**Use Case**: サーバーレスで REST API を構築する場合。WAF によるレート制限・IP 制御を含むセキュアな API 基盤。

---

### cdk-cloudfront-s3

CloudFront + S3 による静的サイト配信 (SPA)。OAC、ACM 証明書、Route53 DNS を含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| S3 | `s3.ts` | S3 Bucket (origin) |
| ACM | `acm.ts` | ACM Certificate (us-east-1) |
| CloudFront | `cloudFront.ts` | Distribution, OAC, Cache Policy |
| Route53 | `route53.ts` | A Record (alias to CloudFront) |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| domainName | string | Site domain name |
| hostedZoneId | string | Route53 hosted zone ID |
| priceClass | string | CloudFront price class |

**Use Case**: React/Vue/Angular などの SPA や静的サイトを CloudFront + S3 で配信する場合。カスタムドメイン + HTTPS を含む構成。

---

### cdk-rds-aurora

Aurora Serverless v2 (PostgreSQL) の構成。Secrets Manager によるパスワード管理と KMS 暗号化を含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| Network | `network.ts` | VPC, Subnets (DB subnet group) |
| KMS | `kms.ts` | KMS Key (storage encryption) |
| IAM Role | `iamRole.ts` | RDS monitoring role, Application access role |
| Secrets Manager | `secretsManager.ts` | DB credentials secret |
| Security Group | `securityGroup.ts` | Aurora SG |
| RDS | `rds.ts` | Aurora Cluster, Instances, Parameter Groups |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| vpcCidr | string | VPC CIDR block |
| engineVersion | string | Aurora PostgreSQL version |
| minACU | number | Serverless v2 minimum ACU |
| maxACU | number | Serverless v2 maximum ACU |
| deletionProtection | boolean | Deletion protection flag |

**Use Case**: リレーショナルデータベースが必要な場合。Serverless v2 により負荷に応じた自動スケーリングでコスト最適化する。

---

### cdk-opensearch-serverless

OpenSearch Serverless コレクションの構成。VPC エンドポイント経由のプライベートアクセスを含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| Network | `network.ts` | VPC, Subnets |
| IAM Role | `iamRole.ts` | Data access role |
| Security Group | `securityGroup.ts` | VPC Endpoint SG |
| OpenSearch Serverless | `openSearchServerless.ts` | Collection, VPC Endpoint, Access/Security/Network Policies |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| vpcCidr | string | VPC CIDR block |
| collectionName | string | Collection name |
| collectionType | string | Collection type (SEARCH/TIMESERIES/VECTORSEARCH) |

**Use Case**: 全文検索やログ分析基盤をサーバーレスで構築する場合。クラスター管理不要で VPC 内からセキュアにアクセスする構成。

---

### cdk-cognito

Cognito User Pool による認証基盤。Lambda Triggers によるカスタム認証フローを含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| IAM Role | `iamRole.ts` | Lambda execution role, Cognito role |
| Lambda Triggers | `lambdaTriggers.ts` | Pre Sign-up, Post Confirmation Lambda |
| Cognito | `cognito.ts` | User Pool, App Client, Domain |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| userPoolName | string | User Pool name |
| selfSignUpEnabled | boolean | Self sign-up enabled flag |
| mfaEnabled | boolean | MFA enforcement |
| passwordMinLength | number | Minimum password length |

**Use Case**: アプリケーションのユーザー認証基盤を構築する場合。サインアップ、サインイン、MFA、Lambda Triggers によるカスタムフローを提供する。

---

### cdk-stepfunctions

Step Functions によるワークフロー・バッチ処理。Lambda、SQS、SNS と連携する。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| IAM Role | `iamRole.ts` | Step Functions role, Lambda role |
| Lambda | `lambda.ts` | Lambda Functions (workflow steps) |
| SQS/SNS | `sqsSns.ts` | SQS Queue, SNS Topic |
| Step Functions | `stepFunctions.ts` | State Machine, Definition |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| stateMachineName | string | State Machine name |
| lambdaTimeout | number | Lambda timeout (seconds) |
| sqsVisibilityTimeout | number | SQS visibility timeout (seconds) |

**Use Case**: 複数ステップのワークフローやバッチ処理を Step Functions で制御する場合。エラーハンドリング、リトライ、並列処理を含むオーケストレーション。

---

### cdk-s3-eventdriven

S3 イベント駆動パイプライン。EventBridge + Lambda + SQS によるイベント処理を含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| IAM Role | `iamRole.ts` | Lambda role, EventBridge role |
| S3 | `s3.ts` | S3 Bucket (event source) |
| SQS | `sqs.ts` | SQS Queue, Dead Letter Queue |
| Event Driven | `eventDriven.ts` | EventBridge Rule, Lambda Function |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| bucketName | string | Source S3 bucket name |
| eventPattern | string | S3 event filter pattern |
| lambdaTimeout | number | Lambda timeout (seconds) |
| dlqMaxReceiveCount | number | DLQ max receive count |

**Use Case**: S3 へのファイルアップロードをトリガーに自動処理を実行する場合。画像変換、データ変換、ファイル検証などのイベント駆動パイプライン。

---

## CI/CD

CI/CD パイプラインのテンプレート。

> [!NOTE]
> `cdk-cicd-lambda` は CFn Migration カテゴリに記載。

### cdk-cicd-ecs

ECS Blue/Green デプロイパイプライン。CodePipeline + CodeBuild + CodeDeploy による自動デプロイを構築する。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| S3 | `s3.ts` | Artifact Bucket |
| ECR | `ecr.ts` | ECR Repository |
| IAM Role | `iamRole.ts` | CodeBuild role, CodePipeline role, CodeDeploy role |
| CodeBuild | `codeBuild.ts` | CodeBuild Project |
| CodePipeline | `codePipeline.ts` | CodePipeline, CodeDeploy Deployment Group |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| repositoryName | string | ECR repository name |
| buildComputeType | string | CodeBuild compute type |
| deploymentTimeout | number | Deployment timeout (minutes) |
| terminationWaitTime | number | Blue/Green termination wait (minutes) |

**Use Case**: ECS Fargate ワークロードの Blue/Green デプロイパイプラインを構築する場合。ゼロダウンタイムデプロイとロールバックを自動化する。

---

## Security

セキュリティ・ガバナンスのテンプレート。

### cdk-waf-cloudfront

WAF v2 ルールセットと CloudFront 関連付け。AWS Managed Rules、IP 制限、ログ記録を含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| WAF | `waf.ts` | WAF WebACL, Managed Rule Groups, IP Set, Custom Rules |
| WAF Logging | `wafLogging.ts` | S3 Bucket / Kinesis Firehose (WAF logs) |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| scope | string | WAF scope (CLOUDFRONT) |
| managedRules | string[] | AWS Managed Rule Group names |
| ipAllowList | string[] | Allowed IP CIDR list |
| rateLimit | number | Rate-based rule limit |

**Use Case**: CloudFront ディストリビューションを WAF で保護する場合。OWASP Top 10 対策、Bot 制御、IP 制限、レート制限を含む包括的な Web 保護。

---

### cdk-guardduty-securityhub

GuardDuty + Security Hub + Config によるセキュリティベースライン。EventBridge 通知を含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| Config | `config.ts` | AWS Config Recorder, Delivery Channel |
| GuardDuty | `guardDuty.ts` | GuardDuty Detector |
| Security Hub | `securityHub.ts` | Security Hub, Standards Subscriptions |
| Notification | `notification.ts` | EventBridge Rules, SNS Topic |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| enableGuardDuty | boolean | GuardDuty enabled flag |
| enableSecurityHub | boolean | Security Hub enabled flag |
| notificationEmail | string | Alert notification email |
| securityStandards | string[] | Security Hub standard ARNs |

**Use Case**: AWS アカウントのセキュリティベースラインを構築する場合。脅威検出、セキュリティ標準準拠チェック、自動通知を一括セットアップする。

---

## Network

ネットワーク基盤のテンプレート。

### cdk-privatelink

VPC エンドポイント (Gateway/Interface) の一括作成。S3、ECR、SSM 等 14 種のエンドポイントを含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| Network | `network.ts` | VPC, Subnets |
| IAM Role | `iamRole.ts` | VPC Endpoint policy role |
| Security Group | `securityGroup.ts` | VPC Endpoint SG |
| VPC Endpoint | `vpcEndpoint.ts` | Gateway Endpoints (S3, DynamoDB), Interface Endpoints (ECR, SSM, etc.) |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| vpcCidr | string | VPC CIDR block |
| enabledEndpoints | string[] | List of enabled endpoint service names |

**Use Case**: プライベートサブネットから NAT Gateway を経由せずに AWS サービスにアクセスする場合。コスト削減とセキュリティ強化を同時に実現する。

---

## Operations

運用・監視・バックアップのテンプレート。

### cdk-monitoring

CloudWatch Alarms + Dashboard + SNS 通知による監視基盤。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| SNS | `sns.ts` | SNS Topic, Subscriptions |
| Alarm | `alarm.ts` | CloudWatch Alarms (CPU, Memory, Error Rate, etc.) |
| Dashboard | `dashboard.ts` | CloudWatch Dashboard |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| alarmEmail | string | Alarm notification email |
| dashboardName | string | Dashboard name |
| alarmThresholds | object | Threshold values per metric |

**Use Case**: AWS リソースの監視基盤を構築する場合。アラーム、ダッシュボード、通知を一括セットアップする。

---

### cdk-backup

AWS Backup によるバックアップ戦略。Vault、Plan、Selection を含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| IAM Role | `iamRole.ts` | AWS Backup service role |
| Backup Vault | `backupVault.ts` | Backup Vault, Vault Lock |
| Backup Plan | `backupPlan.ts` | Backup Plan, Rules, Selection |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| vaultName | string | Backup Vault name |
| retentionDays | number | Backup retention period (days) |
| scheduleExpression | string | Backup schedule (cron) |
| targetTagKey | string | Tag key for backup target selection |

**Use Case**: AWS リソースの定期バックアップを一元管理する場合。タグベースの自動選択とライフサイクル管理を含むバックアップ戦略。

---

### cdk-transfer-family

Transfer Family (SFTP) サーバーの構成。S3 ストレージ、カスタムドメインを含む。

**Stacks**

| Stack | Lib File | Main Resources |
|---|---|---|
| Network | `network.ts` | VPC, Subnets, EIP |
| IAM Role | `iamRole.ts` | Transfer user role, Logging role |
| S3 | `s3.ts` | S3 Bucket (storage) |
| Security Group | `securityGroup.ts` | Transfer Server SG |
| Transfer | `transfer.ts` | Transfer Server, User |

**Key Config Parameters**

| Parameter | Type | Description |
|---|---|---|
| vpcCidr | string | VPC CIDR block |
| protocols | string[] | Enabled protocols (SFTP, FTPS) |
| domainName | string | Custom domain for SFTP endpoint |
| userName | string | SFTP user name |
| homeDirectory | string | SFTP home directory path |

**Use Case**: 外部パートナーとの SFTP ファイル転送基盤を構築する場合。VPC 内配置によるセキュアな SFTP サーバーと S3 ストレージの統合。
