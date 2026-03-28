import * as cdk from 'aws-cdk-lib';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { IamRoleStack } from '../../lib/iamRole';
import { BackupVaultStack } from '../../lib/backupVault';
import { BackupPlanStack } from '../../lib/backupPlan';
import { devConfig } from '../../config/dev';
import { prodConfig } from '../../config/prod';

describe('IamRoleStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new IamRoleStack(app, 'TestIamRole', {
      config: devConfig,
      env: { account: 'PLACEHOLDER', region: 'ap-northeast-1' },
    });
    template = Template.fromStack(stack);
  });

  test('creates Backup service role with correct assume role policy', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'backup-dev-iam-role-backup-service',
      AssumeRolePolicyDocument: Match.objectLike({
        Statement: Match.arrayWith([
          Match.objectLike({
            Action: 'sts:AssumeRole',
            Principal: { Service: 'backup.amazonaws.com' },
          }),
        ]),
      }),
      ManagedPolicyArns: Match.arrayWith([
        Match.objectLike({
          'Fn::Join': Match.arrayWith([
            Match.arrayWith([
              Match.stringLikeRegexp('AWSBackupServiceRolePolicyForBackup'),
            ]),
          ]),
        }),
      ]),
    });
  });

  test('creates SNS publish policy for backup notifications', () => {
    template.hasResourceProperties('AWS::IAM::ManagedPolicy', {
      ManagedPolicyName: 'backup-dev-iam-policy-backup-sns-publish',
      PolicyDocument: Match.objectLike({
        Statement: Match.arrayWith([
          Match.objectLike({
            Action: 'sns:Publish',
          }),
        ]),
      }),
    });
  });
});

describe('BackupVaultStack (dev - no custom KMS, no vault lock)', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new BackupVaultStack(app, 'TestBackupVault', {
      config: devConfig,
      env: { account: 'PLACEHOLDER', region: 'ap-northeast-1' },
    });
    template = Template.fromStack(stack);
  });

  test('creates backup vault with correct name', () => {
    template.hasResourceProperties('AWS::Backup::BackupVault', {
      BackupVaultName: 'backup-dev-backup-vault',
    });
  });

  test('does not create KMS key when useCustomKmsKey is false', () => {
    template.resourceCountIs('AWS::KMS::Key', 0);
  });

  test('creates SNS topic for notifications', () => {
    template.hasResourceProperties('AWS::SNS::Topic', {
      TopicName: 'backup-dev-sns-backup-notification',
    });
  });

  test('creates email subscription', () => {
    template.hasResourceProperties('AWS::SNS::Subscription', {
      Protocol: 'email',
      Endpoint: 'backup-dev@example.com',
    });
  });

  test('configures vault notifications for backup events', () => {
    template.hasResourceProperties('AWS::Backup::BackupVault', {
      Notifications: Match.objectLike({
        BackupVaultEvents: [
          'BACKUP_JOB_COMPLETED',
          'BACKUP_JOB_FAILED',
          'RESTORE_JOB_COMPLETED',
        ],
      }),
    });
  });

  test('allows AWS Backup to publish to SNS topic', () => {
    template.hasResourceProperties('AWS::SNS::TopicPolicy', {
      PolicyDocument: Match.objectLike({
        Statement: Match.arrayWith([
          Match.objectLike({
            Action: 'sns:Publish',
            Principal: { Service: 'backup.amazonaws.com' },
          }),
        ]),
      }),
    });
  });
});

describe('BackupVaultStack (prod - custom KMS, vault lock, deny delete)', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new BackupVaultStack(app, 'TestBackupVaultProd', {
      config: prodConfig,
      env: { account: 'PLACEHOLDER', region: 'ap-northeast-1' },
    });
    template = Template.fromStack(stack);
  });

  test('creates KMS key when useCustomKmsKey is true', () => {
    template.hasResourceProperties('AWS::KMS::Key', {
      EnableKeyRotation: true,
    });
  });

  test('creates KMS alias', () => {
    template.hasResourceProperties('AWS::KMS::Alias', {
      AliasName: 'alias/backup-prod-backup-vault-key',
    });
  });

  test('configures vault lock', () => {
    template.hasResourceProperties('AWS::Backup::BackupVault', {
      LockConfiguration: {
        MinRetentionDays: 7,
        MaxRetentionDays: 3650,
        ChangeableForDays: 7,
      },
    });
  });

  test('configures deny delete access policy', () => {
    template.hasResourceProperties('AWS::Backup::BackupVault', {
      AccessPolicy: Match.objectLike({
        Statement: Match.arrayWith([
          Match.objectLike({
            Sid: 'DenyDeleteRecoveryPoint',
            Effect: 'Deny',
            Action: Match.arrayWith(['backup:DeleteRecoveryPoint']),
          }),
        ]),
      }),
    });
  });
});

describe('BackupPlanStack', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new BackupPlanStack(app, 'TestBackupPlan', {
      config: devConfig,
      env: { account: 'PLACEHOLDER', region: 'ap-northeast-1' },
    });
    template = Template.fromStack(stack);
  });

  test('creates backup plan with correct name', () => {
    template.hasResourceProperties('AWS::Backup::BackupPlan', {
      BackupPlan: Match.objectLike({
        BackupPlanName: 'backup-dev-backup-plan',
      }),
    });
  });

  test('creates daily and weekly rules (dev config)', () => {
    template.hasResourceProperties('AWS::Backup::BackupPlan', {
      BackupPlan: Match.objectLike({
        BackupPlanRule: Match.arrayWith([
          Match.objectLike({
            RuleName: 'DailyBackup',
            ScheduleExpression: 'cron(0 5 ? * * *)',
            Lifecycle: { DeleteAfterDays: 35 },
          }),
          Match.objectLike({
            RuleName: 'WeeklyBackup',
            ScheduleExpression: 'cron(0 5 ? * 1 *)',
            Lifecycle: { DeleteAfterDays: 90 },
          }),
        ]),
      }),
    });
  });

  test('does not include monthly rule when disabled', () => {
    template.hasResourceProperties('AWS::Backup::BackupPlan', {
      BackupPlan: Match.objectLike({
        BackupPlanRule: Match.not(
          Match.arrayWith([
            Match.objectLike({ RuleName: 'MonthlyBackup' }),
          ]),
        ),
      }),
    });
  });

  test('creates backup selection with tag-based condition', () => {
    template.hasResourceProperties('AWS::Backup::BackupSelection', {
      BackupSelection: Match.objectLike({
        SelectionName: 'backup-dev-backup-selection',
        ListOfTags: [
          {
            ConditionType: 'STRINGEQUALS',
            ConditionKey: 'Backup',
            ConditionValue: 'true',
          },
        ],
      }),
    });
  });

  test('backup selection references the correct IAM role ARN', () => {
    template.hasResourceProperties('AWS::Backup::BackupSelection', {
      BackupSelection: Match.objectLike({
        IamRoleArn: 'arn:aws:iam::PLACEHOLDER:role/backup-dev-iam-role-backup-service',
      }),
    });
  });
});

describe('BackupPlanStack (prod - with monthly rule)', () => {
  let template: Template;

  beforeAll(() => {
    const app = new cdk.App();
    const stack = new BackupPlanStack(app, 'TestBackupPlanProd', {
      config: prodConfig,
      env: { account: 'PLACEHOLDER', region: 'ap-northeast-1' },
    });
    template = Template.fromStack(stack);
  });

  test('includes monthly rule with cold storage transition', () => {
    template.hasResourceProperties('AWS::Backup::BackupPlan', {
      BackupPlan: Match.objectLike({
        BackupPlanRule: Match.arrayWith([
          Match.objectLike({
            RuleName: 'MonthlyBackup',
            ScheduleExpression: 'cron(0 5 1 * ? *)',
            Lifecycle: {
              DeleteAfterDays: 3650,
              MoveToColdStorageAfterDays: 90,
            },
          }),
        ]),
      }),
    });
  });

  test('creates all three rules for prod', () => {
    template.hasResourceProperties('AWS::Backup::BackupPlan', {
      BackupPlan: Match.objectLike({
        BackupPlanRule: Match.arrayWith([
          Match.objectLike({ RuleName: 'DailyBackup' }),
          Match.objectLike({ RuleName: 'WeeklyBackup' }),
          Match.objectLike({ RuleName: 'MonthlyBackup' }),
        ]),
      }),
    });
  });
});
