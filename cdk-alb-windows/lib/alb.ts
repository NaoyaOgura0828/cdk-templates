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

    const vpc = ec2.Vpc.fromLookup(this, 'VpcLookup', {
      tags: { Name: n.vpcName },
    });

    const subnetPublic1a = ec2.Subnet.fromSubnetAttributes(this, 'SubnetPublic1a', {
      subnetId: cdk.Fn.importValue(`${n.prefix}-subnet-public-1a-id`),
      availabilityZone: `${config.region}a`,
    });

    const subnetPublic1d = ec2.Subnet.fromSubnetAttributes(this, 'SubnetPublic1d', {
      subnetId: cdk.Fn.importValue(`${n.prefix}-subnet-public-1d-id`),
      availabilityZone: `${config.region}d`,
    });

    // ALB
    const alb = new elbv2.CfnLoadBalancer(this, 'ApplicationLoadBalancer', {
      type: 'application',
      name: n.albName,
      scheme: 'internet-facing',
      ipAddressType: config.albIpAddressType,
      subnets: [subnetPublic1a.subnetId, subnetPublic1d.subnetId],
      securityGroups: [
        cdk.Fn.importValue(`${n.prefix}-securitygroup-alb-id`),
      ],
      loadBalancerAttributes: [
        { key: 'routing.http.x_amzn_tls_version_and_cipher_suite.enabled', value: String(config.albIsTlsVersionAndCipherSuiteEnabled) },
        { key: 'waf.fail_open.enabled', value: String(config.albIsWafFailOpenEnabled) },
        { key: 'routing.http2.enabled', value: String(config.albIsHttp2Enabled) },
        { key: 'idle_timeout.timeout_seconds', value: String(config.albIdleTimeoutSeconds) },
        { key: 'client_keep_alive.seconds', value: String(config.albClientKeepAliveSeconds) },
        { key: 'routing.http.desync_mitigation_mode', value: config.albDesyncMitigationMode },
        { key: 'routing.http.xff_header_processing.mode', value: config.albXffHeaderProcessingMode },
        { key: 'routing.http.xff_client_port.enabled', value: String(config.albIsXffClientPortEnabled) },
        { key: 'routing.http.preserve_host_header.enabled', value: String(config.albIsPreserveHostHeaderEnabled) },
        { key: 'deletion_protection.enabled', value: String(config.albIsDeletionProtectionEnabled) },
        { key: 'access_logs.s3.enabled', value: String(config.albIsAccessLogsEnabled) },
        { key: 'connection_logs.s3.enabled', value: String(config.albIsConnectionLogsEnabled) },
      ],
      tags: [
        { key: 'Name', value: n.albName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Target Group
    const tg = new elbv2.CfnTargetGroup(this, 'ApplicationLoadBalancerTargetGroup', {
      targetType: 'instance',
      name: n.tgName,
      vpcId: vpc.vpcId,
      protocol: 'HTTP',
      port: 80,
      healthCheckProtocol: 'HTTP',
      healthCheckPort: 'traffic-port',
      healthCheckPath: config.tgHealthCheckPath,
      healthyThresholdCount: config.tgHealthyThresholdCount,
      unhealthyThresholdCount: config.tgUnhealthyThresholdCount,
      healthCheckTimeoutSeconds: config.tgHealthCheckTimeoutSeconds,
      healthCheckIntervalSeconds: config.tgHealthCheckIntervalSeconds,
      tags: [
        { key: 'Name', value: n.tgName },
        { key: 'SystemName', value: n.sys },
        { key: 'EnvType', value: config.envType },
      ],
    });

    // Listener
    new elbv2.CfnListener(this, 'ApplicationLoadBalancerListener', {
      loadBalancerArn: alb.ref,
      protocol: 'HTTP',
      port: 80,
      defaultActions: [
        {
          type: 'forward',
          targetGroupArn: tg.ref,
        },
      ],
    });
  }
}
