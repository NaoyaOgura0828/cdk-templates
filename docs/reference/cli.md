# CDK CLI Commands Reference

本プロジェクトで使用する CDK CLI コマンドと npm scripts の一覧。

## npm scripts

各テンプレートの `package.json` に定義されているスクリプト。

| コマンド | 説明 |
|---|---|
| `npm run build` | TypeScript をコンパイル（`tsc`） |
| `npm run watch` | TypeScript をウォッチモードでコンパイル（`tsc -w`） |
| `npm test` | Jest テストを実行 |
| `npm run cdk` | CDK CLI のラッパー |

## 環境の指定

CDK コンテキストパラメータ `-c env` で対象環境を切り替える。

| 値 | 説明 |
|---|---|
| `-c env=dev` | dev 環境のスタックのみを対象にする |
| `-c env=prod` | prod 環境のスタックのみを対象にする |
| 未指定 | dev と prod の両方のスタックを対象にする |

```bash
npx cdk synth -c env=dev
npx cdk deploy -c env=prod --all
```

## CDK コマンド一覧

### synth

CloudFormation テンプレートを生成する。デプロイせずにテンプレートの内容を確認する際に使用する。

```bash
npx cdk synth -c env=dev
npx cdk synth -c env=dev <StackName>
```

### diff

デプロイ済みスタックと現在のコードの差分を表示する。

```bash
npx cdk diff -c env=dev
npx cdk diff -c env=dev --all
npx cdk diff -c env=dev <StackName>
```

### deploy

スタックをデプロイする。

```bash
npx cdk deploy -c env=dev --all
npx cdk deploy -c env=dev <StackName>
npx cdk deploy -c env=dev <StackName> --exclusively
```

| フラグ | 説明 |
|---|---|
| `--all` | 全スタックをデプロイする |
| `--exclusively` | 指定スタックのみデプロイし、依存スタックを含めない |
| `--require-approval never` | IAM/セキュリティ変更の承認プロンプトをスキップする |
| `--require-approval broadening` | セキュリティを緩和する変更のみ承認を求める（既定値） |
| `--require-approval any-change` | 全変更で承認を求める |
| `--hotswap` | Lambda/ECS 等のホットスワップ可能なリソースを高速デプロイする（開発用） |
| `--outputs-file outputs.json` | スタック出力を JSON ファイルに保存する |

> [!WARNING]
> `--require-approval never` は CI/CD パイプライン向け。手動デプロイでは使用しないこと。

> [!CAUTION]
> `--hotswap` は CloudFormation を経由しないため、ドリフトが発生する。本番環境では使用しないこと。

### destroy

スタックを削除する。

```bash
npx cdk destroy -c env=dev --all
npx cdk destroy -c env=dev <StackName>
```

> [!CAUTION]
> `destroy` はリソースを削除する破壊的操作。`DeletionPolicy: Retain` が設定されていないリソースは完全に削除される。

### list

定義済みスタック一覧を表示する。

```bash
npx cdk list -c env=dev
npx cdk list -c env=prod
```

### bootstrap

CDK を利用するための初回セットアップ。対象アカウント・リージョンに CDKToolkit スタックを作成する。

```bash
npx cdk bootstrap aws://<ACCOUNT_ID>/ap-northeast-1
```

## テストコマンド

Jest によるスナップショットテストとユニットテストを実行する。

| コマンド | 説明 |
|---|---|
| `npm test` | 全テストを実行 |
| `npx jest --verbose` | 詳細出力でテストを実行 |
| `npx jest --updateSnapshot` | スナップショットを更新 |
| `npx jest <pattern>` | パターンに一致するテストファイルのみ実行 |
| `npx jest --coverage` | カバレッジレポートを生成 |
