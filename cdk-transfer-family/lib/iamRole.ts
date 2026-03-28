import * as cdk from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface IamRoleStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class IamRoleStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: IamRoleStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);
    const bucketName = n.sftpBucketName(config.account, config.s3.bucketSuffix);

    // Transfer Family Service Role
    const transferServiceRole = new iam.Role(this, 'TransferServiceRole', {
      roleName: n.transferServiceRoleName,
      assumedBy: new iam.ServicePrincipal('transfer.amazonaws.com'),
    });
    new iam.ManagedPolicy(this, 'TransferServicePolicy', {
      managedPolicyName: `${n.prefix}-iam-policy-transfer-service`,
      roles: [transferServiceRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowInvokeLambda',
          actions: ['lambda:InvokeFunction'],
          resources: [`arn:aws:lambda:${config.region}:${config.account}:function:${n.prefix}-*`],
        }),
      ],
    });

    // Transfer User Role (scoped S3 access)
    const transferUserRole = new iam.Role(this, 'TransferUserRole', {
      roleName: n.transferUserRoleName,
      assumedBy: new iam.ServicePrincipal('transfer.amazonaws.com'),
    });
    new iam.ManagedPolicy(this, 'TransferUserPolicy', {
      managedPolicyName: `${n.prefix}-iam-policy-transfer-user`,
      roles: [transferUserRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowListBucket',
          actions: ['s3:ListBucket'],
          resources: [`arn:aws:s3:::${bucketName}`],
        }),
        new iam.PolicyStatement({
          sid: 'AllowS3ObjectAccess',
          actions: [
            's3:GetObject',
            's3:PutObject',
            's3:DeleteObject',
          ],
          resources: [`arn:aws:s3:::${bucketName}/*`],
        }),
      ],
    });

    // CloudWatch Logs Role for Transfer Family structured logging
    const transferLoggingRole = new iam.Role(this, 'TransferLoggingRole', {
      roleName: n.transferLoggingRoleName,
      assumedBy: new iam.ServicePrincipal('transfer.amazonaws.com'),
    });
    new iam.ManagedPolicy(this, 'TransferLoggingPolicy', {
      managedPolicyName: `${n.prefix}-iam-policy-transfer-logging`,
      roles: [transferLoggingRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowCloudWatchLogs',
          actions: [
            'logs:CreateLogGroup',
            'logs:CreateLogStream',
            'logs:PutLogEvents',
            'logs:DescribeLogStreams',
          ],
          resources: ['*'],
        }),
      ],
    });

    // VPC Flow Log Delivery Role
    const flowLogDeliveryRole = new iam.Role(this, 'FlowLogDeliveryRole', {
      roleName: n.flowLogDeliveryRoleName,
      assumedBy: new iam.ServicePrincipal('vpc-flow-logs.amazonaws.com'),
    });
    new iam.ManagedPolicy(this, 'FlowLogDeliveryPolicy', {
      managedPolicyName: `${n.prefix}-iam-policy-flowlog-delivery`,
      roles: [flowLogDeliveryRole],
      statements: [
        new iam.PolicyStatement({
          sid: 'AllowCloudWatchLogs',
          actions: [
            'logs:CreateLogGroup',
            'logs:CreateLogStream',
            'logs:PutLogEvents',
            'logs:DescribeLogGroups',
            'logs:DescribeLogStreams',
          ],
          resources: ['*'],
        }),
      ],
    });
  }
}
