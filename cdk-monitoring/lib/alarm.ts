import * as cdk from 'aws-cdk-lib';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/types';
import { naming } from '../config/naming';

export interface AlarmStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

export class AlarmStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: AlarmStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);
    const alarmActions = [n.snsTopicArn(config.account, config.region)];
    const { evaluationPeriods, period } = config.alarm;

    // EC2 CPU Utilization
    if (config.alarm.ec2.enabled) {
      new cloudwatch.CfnAlarm(this, 'Ec2CpuAlarm', {
        alarmName: n.alarmName('ec2', 'cpu-utilization'),
        alarmDescription: 'EC2 CPU Utilization alarm',
        namespace: 'AWS/EC2',
        metricName: 'CPUUtilization',
        dimensions: [{ name: 'InstanceId', value: config.alarm.ec2.instanceId }],
        statistic: 'Average',
        period,
        evaluationPeriods,
        threshold: config.alarm.ec2.cpuThreshold,
        comparisonOperator: 'GreaterThanOrEqualToThreshold',
        treatMissingData: 'missing',
        alarmActions,
        okActions: alarmActions,
      });
    }

    // RDS CPU Utilization
    if (config.alarm.rds.enabled) {
      new cloudwatch.CfnAlarm(this, 'RdsCpuAlarm', {
        alarmName: n.alarmName('rds', 'cpu-utilization'),
        alarmDescription: 'RDS CPU Utilization alarm',
        namespace: 'AWS/RDS',
        metricName: 'CPUUtilization',
        dimensions: [{ name: 'DBClusterIdentifier', value: config.alarm.rds.dbClusterIdentifier }],
        statistic: 'Average',
        period,
        evaluationPeriods,
        threshold: config.alarm.rds.cpuThreshold,
        comparisonOperator: 'GreaterThanOrEqualToThreshold',
        treatMissingData: 'missing',
        alarmActions,
        okActions: alarmActions,
      });
    }

    // ALB 5XX Error Rate
    if (config.alarm.alb.enabled) {
      new cloudwatch.CfnAlarm(this, 'Alb5xxAlarm', {
        alarmName: n.alarmName('alb', '5xx-error'),
        alarmDescription: 'ALB 5XX Error Rate alarm',
        namespace: 'AWS/ApplicationELB',
        metricName: 'HTTPCode_ELB_5XX_Count',
        dimensions: [{ name: 'LoadBalancer', value: config.alarm.alb.loadBalancer }],
        statistic: 'Sum',
        period,
        evaluationPeriods,
        threshold: config.alarm.alb.error5xxThreshold,
        comparisonOperator: 'GreaterThanOrEqualToThreshold',
        treatMissingData: 'notBreaching',
        alarmActions,
        okActions: alarmActions,
      });

      // ALB Target Response Time
      new cloudwatch.CfnAlarm(this, 'AlbResponseTimeAlarm', {
        alarmName: n.alarmName('alb', 'response-time'),
        alarmDescription: 'ALB Target Response Time alarm',
        namespace: 'AWS/ApplicationELB',
        metricName: 'TargetResponseTime',
        dimensions: [
          { name: 'LoadBalancer', value: config.alarm.alb.loadBalancer },
          { name: 'TargetGroup', value: config.alarm.alb.targetGroup },
        ],
        statistic: 'Average',
        period,
        evaluationPeriods,
        threshold: config.alarm.alb.responseTimeThreshold,
        comparisonOperator: 'GreaterThanOrEqualToThreshold',
        treatMissingData: 'missing',
        alarmActions,
        okActions: alarmActions,
      });
    }

    // ECS CPU Utilization
    if (config.alarm.ecs.enabled) {
      new cloudwatch.CfnAlarm(this, 'EcsCpuAlarm', {
        alarmName: n.alarmName('ecs', 'cpu-utilization'),
        alarmDescription: 'ECS Service CPU Utilization alarm',
        namespace: 'AWS/ECS',
        metricName: 'CPUUtilization',
        dimensions: [
          { name: 'ClusterName', value: config.alarm.ecs.clusterName },
          { name: 'ServiceName', value: config.alarm.ecs.serviceName },
        ],
        statistic: 'Average',
        period,
        evaluationPeriods,
        threshold: config.alarm.ecs.cpuThreshold,
        comparisonOperator: 'GreaterThanOrEqualToThreshold',
        treatMissingData: 'missing',
        alarmActions,
        okActions: alarmActions,
      });

      // ECS Memory Utilization
      new cloudwatch.CfnAlarm(this, 'EcsMemoryAlarm', {
        alarmName: n.alarmName('ecs', 'memory-utilization'),
        alarmDescription: 'ECS Service Memory Utilization alarm',
        namespace: 'AWS/ECS',
        metricName: 'MemoryUtilization',
        dimensions: [
          { name: 'ClusterName', value: config.alarm.ecs.clusterName },
          { name: 'ServiceName', value: config.alarm.ecs.serviceName },
        ],
        statistic: 'Average',
        period,
        evaluationPeriods,
        threshold: config.alarm.ecs.memoryThreshold,
        comparisonOperator: 'GreaterThanOrEqualToThreshold',
        treatMissingData: 'missing',
        alarmActions,
        okActions: alarmActions,
      });
    }

    // Lambda Error Count
    if (config.alarm.lambda.enabled) {
      new cloudwatch.CfnAlarm(this, 'LambdaErrorAlarm', {
        alarmName: n.alarmName('lambda', 'error-count'),
        alarmDescription: 'Lambda Error Count alarm',
        namespace: 'AWS/Lambda',
        metricName: 'Errors',
        dimensions: [{ name: 'FunctionName', value: config.alarm.lambda.functionName }],
        statistic: 'Sum',
        period,
        evaluationPeriods,
        threshold: config.alarm.lambda.errorThreshold,
        comparisonOperator: 'GreaterThanOrEqualToThreshold',
        treatMissingData: 'notBreaching',
        alarmActions,
        okActions: alarmActions,
      });

      // Lambda Duration
      new cloudwatch.CfnAlarm(this, 'LambdaDurationAlarm', {
        alarmName: n.alarmName('lambda', 'duration'),
        alarmDescription: 'Lambda Duration alarm',
        namespace: 'AWS/Lambda',
        metricName: 'Duration',
        dimensions: [{ name: 'FunctionName', value: config.alarm.lambda.functionName }],
        statistic: 'Average',
        period,
        evaluationPeriods,
        threshold: config.alarm.lambda.durationThreshold,
        comparisonOperator: 'GreaterThanOrEqualToThreshold',
        treatMissingData: 'missing',
        alarmActions,
        okActions: alarmActions,
      });
    }

    // Tags
    cdk.Tags.of(this).add('Name', `${n.prefix}-alarms`);
    cdk.Tags.of(this).add('SystemName', n.sys);
    cdk.Tags.of(this).add('EnvType', config.envType);
  }
}
