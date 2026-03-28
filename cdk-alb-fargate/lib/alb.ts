import * as cdk from 'aws-cdk-lib';
import * as elbv2 from 'aws-cdk-lib/aws-elasticloadbalancingv2';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface AlbStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class AlbStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: AlbStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    // Lookup VPC and subnets
    const vpc = ec2.Vpc.fromLookup(this, 'VpcLookup', {
      tags: { Name: n.vpcName },
    });

    const albSgId = ec2.SecurityGroup.fromLookupByName(this, 'AlbSgLookup',
      n.sgAlbName, vpc,
    ).securityGroupId;

    // ALB
    const alb = new elbv2.CfnLoadBalancer(this, 'Alb', {
      name: n.albName,
      scheme: 'internet-facing',
      type: 'application',
      ipAddressType: 'ipv4',
      securityGroups: [albSgId],
      subnets: vpc.publicSubnets.map((s) => s.subnetId),
      loadBalancerAttributes: [
        { key: 'idle_timeout.timeout_seconds', value: String(config.albIdleTimeout) },
      ],
      tags: [
        { key: 'Name', value: n.albName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Target Group (IP type for Fargate awsvpc)
    const targetGroup = new elbv2.CfnTargetGroup(this, 'TargetGroup', {
      name: n.targetGroupName,
      protocol: 'HTTP',
      port: config.ecsContainerPort,
      targetType: 'ip',
      vpcId: vpc.vpcId,
      healthCheckEnabled: true,
      healthCheckProtocol: 'HTTP',
      healthCheckPath: config.albHealthCheckPath,
      healthCheckIntervalSeconds: config.albHealthCheckInterval,
      healthyThresholdCount: config.albHealthyThreshold,
      unhealthyThresholdCount: config.albUnhealthyThreshold,
      tags: [
        { key: 'Name', value: n.targetGroupName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // HTTP Listener (port 80)
    new elbv2.CfnListener(this, 'ListenerHttp', {
      loadBalancerArn: alb.ref,
      protocol: 'HTTP',
      port: 80,
      defaultActions: config.acmCertificateArn
        ? [
            {
              type: 'redirect',
              redirectConfig: {
                protocol: 'HTTPS',
                port: '443',
                statusCode: 'HTTP_301',
              },
            },
          ]
        : [
            {
              type: 'forward',
              targetGroupArn: targetGroup.ref,
            },
          ],
    });

    // HTTPS Listener (port 443, optional)
    if (config.acmCertificateArn) {
      new elbv2.CfnListener(this, 'ListenerHttps', {
        loadBalancerArn: alb.ref,
        protocol: 'HTTPS',
        port: 443,
        sslPolicy: 'ELBSecurityPolicy-TLS13-1-2-2021-06',
        certificates: [{ certificateArn: config.acmCertificateArn }],
        defaultActions: [
          {
            type: 'forward',
            targetGroupArn: targetGroup.ref,
          },
        ],
      });
    }
  }
}
