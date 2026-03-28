# ADR-002: L1 Constructs for Network Resources

## Status

Accepted

## Context

AWS CDK は以下の3レベルのコンストラクトを提供する。

| レベル | 例 | 特徴 |
|---|---|---|
| L1（Cfn*） | `ec2.CfnVPC`, `ec2.CfnSubnet` | CloudFormation リソースと 1:1 対応 |
| L2 | `ec2.Vpc`, `ec2.Subnet` | 複数リソースをまとめ、合理的なデフォルトを提供 |
| L3 | `ecs_patterns.ApplicationLoadBalancedFargateService` | 一般的なパターンを1つのコンストラクトで実現 |

CDK の L2 `ec2.Vpc` コンストラクトは、以下のリソースを自動的に作成する。

- AZ ごとのパブリック/プライベートサブネット
- NAT Gateway（AZ 数分）
- Internet Gateway
- Route Table とその関連付け

本プロジェクトは既存の CloudFormation テンプレートを CDK に移行する目的で作成されている。移行の検証には、CDK が生成する CloudFormation テンプレートが既存テンプレートと一致することを確認する必要がある。L2 `ec2.Vpc` が自動生成するリソース構成は既存テンプレートの構成と一致しないケースが多い。

## Decision

ネットワークリソース（VPC、Subnet、Internet Gateway、NAT Gateway、Route Table 等）には L1 コンストラクト（`CfnVPC`、`CfnSubnet` 等）を使用する。

IAM、ECR、S3 など、L2 のデフォルト動作が要件と合致するサービスについては L2 コンストラクトを使用する。

```typescript
// Network: L1 で明示的に制御
const vpc = new ec2.CfnVPC(this, 'Vpc', {
  cidrBlock: config.vpcCidrBlock,
  enableDnsSupport: true,
  enableDnsHostnames: true,
  tags: [{ key: 'Name', value: n.vpcName }],
});

const subnetPublic1a = new ec2.CfnSubnet(this, 'SubnetPublic1a', {
  vpcId: vpc.ref,
  cidrBlock: config.subnetPublicCidrBlock1a,
  availabilityZone: `${config.region}a`,
  mapPublicIpOnLaunch: true,
  tags: [{ key: 'Name', value: n.subnetPublic1aName }],
});
```

## Alternatives Considered

### L2 VPC with Escape Hatches

L2 `ec2.Vpc` を使用し、不要なリソースの削除や設定変更を `node.defaultChild` や `addOverride` で行う。

- 利点: L2 の便利なメソッド（`selectSubnets` 等）が使える
- 欠点: escape hatch の多用でコードが読みにくくなる。L2 のバージョンアップで内部実装が変わるとオーバーライドが壊れるリスクがある

### L2 for Everything

全リソースに L2 コンストラクトを使用し、既存テンプレートとの差分は許容する。

- 利点: コードが簡潔になる。CDK のベストプラクティスに沿う
- 欠点: 既存 CloudFormation テンプレートとの差分検証が困難。移行時にリソース再作成が発生するリスクがある

### L1 for Everything

全リソースに L1 コンストラクトを使用する。

- 利点: CloudFormation テンプレートとの完全な対応が取れる
- 欠点: IAM ポリシーや ECR ライフサイクルルールなど、L2 で十分なリソースまで冗長なコードになる

## Consequences

### 利点

- ネットワークリソースの構成を完全に制御できる
- 既存 CloudFormation テンプレートとの差分比較が容易
- CloudFormation から CDK への移行（`cdk import`）時にリソースの物理構成が一致する
- NAT Gateway の条件付き作成（`isCreateNatGateway`）を自然に実装できる

### 欠点

- L2 と比較してコード量が多くなる（VPC + Subnet + Route Table + 関連付け等を個別に記述）
- L2 の便利メソッド（`vpc.selectSubnets()` 等）が使えない
- L1 と L2 が混在するため、チームメンバーに両方の知識が求められる
