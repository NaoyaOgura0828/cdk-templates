import * as cdk from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as transfer from 'aws-cdk-lib/aws-transfer';
import * as route53 from 'aws-cdk-lib/aws-route53';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface TransferStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class TransferStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: TransferStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);
    const bucketName = n.sftpBucketName(config.account, config.s3.bucketSuffix);

    // Resolve IAM role ARNs via naming
    const loggingRoleArn = n.roleArn(config.account, n.transferLoggingRoleName);
    const userRoleArn = n.roleArn(config.account, n.transferUserRoleName);

    // Build endpoint details for VPC type
    let endpointDetails: transfer.CfnServer.EndpointDetailsProperty | undefined;

    if (config.transfer.endpointType === 'VPC') {
      const vpc = ec2.Vpc.fromLookup(this, 'VpcLookup', {
        tags: { Name: n.vpcName },
      });

      const sg = ec2.SecurityGroup.fromLookupByName(
        this,
        'SgLookup',
        n.sftpSgName,
        vpc,
      );

      // Allocate an EIP for the Transfer server
      const transferEip = new ec2.CfnEIP(this, 'TransferEip', {
        tags: [
          { key: 'Name', value: n.transferEipName },
          { key: 'SystemName', value: n.sys },
          { key: 'EnvType', value: config.envType },
        ],
      });

      endpointDetails = {
        vpcId: vpc.vpcId,
        subnetIds: [vpc.publicSubnets[0].subnetId],
        securityGroupIds: [sg.securityGroupId],
        addressAllocationIds: [transferEip.attrAllocationId],
      };
    }

    // Transfer Server
    const server = new transfer.CfnServer(this, 'TransferServer', {
      protocols: config.transfer.protocols,
      endpointType: config.transfer.endpointType,
      ...(endpointDetails && { endpointDetails }),
      identityProviderType: 'SERVICE_MANAGED',
      loggingRole: loggingRoleArn,
      structuredLogDestinations: [
        `arn:aws:logs:${config.region}:${config.account}:log-group:/aws/transfer/${n.transferServerName}:*`,
      ],
      securityPolicyName: config.transfer.securityPolicy,
      tags: [
        { key: 'Name', value: n.transferServerName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Transfer User
    new transfer.CfnUser(this, 'TransferUser', {
      serverId: server.attrServerId,
      userName: config.user.userName,
      role: userRoleArn,
      homeDirectoryType: 'LOGICAL',
      homeDirectoryMappings: [
        {
          entry: '/',
          target: `/${bucketName}/${config.user.userName}`,
        },
      ],
      sshPublicKeys: [config.user.sshPublicKey],
      tags: [
        { key: 'Name', value: n.transferUserName(config.user.userName) },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Route53 Record (optional)
    if (config.route53.enableCustomDomain && config.route53.hostedZoneName && config.route53.domainName) {
      const hostedZone = route53.HostedZone.fromLookup(this, 'HostedZoneLookup', {
        domainName: config.route53.hostedZoneName,
      });

      new route53.CnameRecord(this, 'SftpCnameRecord', {
        zone: hostedZone,
        recordName: config.route53.domainName,
        domainName: `${server.attrServerId}.server.transfer.${config.region}.amazonaws.com`,
        ttl: cdk.Duration.minutes(5),
      });
    }
  }
}
