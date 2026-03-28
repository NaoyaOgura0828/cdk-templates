import * as cdk from 'aws-cdk-lib';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import { Construct } from 'constructs';
import { EnvironmentConfig, DashboardWidgetConfig } from '../config/types';
import { naming } from '../config/naming';

export interface DashboardStackProps extends cdk.StackProps {
  readonly config: EnvironmentConfig;
}

interface MetricWidget {
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  properties: {
    title: string;
    metrics: (string | { period: number })[][];
    period: number;
    region: string;
    view: string;
    stat: string;
  };
}

export class DashboardStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: DashboardStackProps) {
    super(scope, id, props);

    const { config } = props;
    const n = naming(config.envType);

    const widgets: MetricWidget[] = config.dashboard.widgets.map((widgetConfig, index) => {
      return this.buildWidget(widgetConfig, config.region, index);
    });

    const dashboardBody = JSON.stringify({ widgets });

    new cloudwatch.CfnDashboard(this, 'Dashboard', {
      dashboardName: config.dashboard.dashboardName,
      dashboardBody,
    });

    // Tags
    cdk.Tags.of(this).add('Name', n.dashboardName);
    cdk.Tags.of(this).add('SystemName', n.sys);
    cdk.Tags.of(this).add('EnvType', config.envType);
  }

  private buildWidget(
    widgetConfig: DashboardWidgetConfig,
    region: string,
    index: number,
  ): MetricWidget {
    const dimensionPairs = Object.entries(widgetConfig.dimensions).flat();

    const metrics = widgetConfig.metrics.map((metricName) => [
      widgetConfig.namespace,
      metricName,
      ...dimensionPairs,
    ]);

    // Layout: 2 widgets per row, each 12 wide x 6 tall
    const col = index % 2;
    const row = Math.floor(index / 2);

    return {
      type: 'metric',
      x: col * 12,
      y: row * 6,
      width: 12,
      height: 6,
      properties: {
        title: `${widgetConfig.namespace} Metrics`,
        metrics,
        period: widgetConfig.period,
        region,
        view: 'timeSeries',
        stat: 'Average',
      },
    };
  }
}
