import {
  CloudWatchClient,
  type MetricDatum,
  PutMetricDataCommand,
} from '@aws-sdk/client-cloudwatch';

/** CloudWatch namespace for the application's own metrics (the instance role may write only this and CWAgent). */
export const METRICS_NAMESPACE = 'Supporters/App';
export const METRIC = {
  /** Request latency in ms, as a distribution: alarms use the p95 statistic. */
  latency: 'RequestLatency',
  requests: 'Requests',
  /** Responses with a 5xx status. */
  serverErrors: 'Http5xx',
  /** Jobs waiting across the BullMQ queues (dead-letter excluded). */
  queueBacklog: 'QueueBacklog',
} as const;

/**
 * Upper bounds (ms) of the latency histogram. A sample is recorded as its bucket's bound, so a
 * reported percentile is accurate to the bucket width (about 25%). 35 buckets stay well under
 * PutMetricData's limit of 150 values per datum.
 */
export const LATENCY_BUCKETS_MS = [
  1, 2, 3, 5, 7, 10, 15, 20, 30, 40, 50, 75, 100, 150, 200, 250, 300, 400, 500, 600, 750, 1_000,
  1_250, 1_500, 2_000, 2_500, 3_000, 4_000, 5_000, 7_500, 10_000, 15_000, 20_000, 30_000, 60_000,
];

export interface MetricsSink {
  put(namespace: string, data: MetricDatum[]): Promise<void>;
}

export class CloudWatchSink implements MetricsSink {
  private readonly client: CloudWatchClient;

  constructor(region: string) {
    this.client = new CloudWatchClient({ region });
  }

  async put(namespace: string, data: MetricDatum[]) {
    await this.client.send(new PutMetricDataCommand({ Namespace: namespace, MetricData: data }));
  }
}

/**
 * Aggregates request metrics in memory and publishes one batch per interval, so the cost is a
 * single PutMetricData call a minute (about $0.4 a month) however busy the API is. Nothing is
 * stored per request. CloudWatch Embedded Metric Format would be free, but the containers log
 * through Docker's json-file driver, which wraps every line and stops CloudWatch Logs from
 * recognising it.
 */
export class MetricsReporter {
  private counts = new Map<number, number>();
  private requests = 0;
  private serverErrors = 0;

  constructor(
    private readonly sink: MetricsSink,
    private readonly environment: string,
    /** Jobs waiting in the queues right now. */
    private readonly queueBacklog: () => Promise<number>,
    private readonly onError: (error: unknown) => void,
    private readonly now: () => Date = () => new Date(),
  ) {}

  record(latencyMs: number, statusCode: number) {
    const bound = LATENCY_BUCKETS_MS.find((limit) => latencyMs <= limit) ?? 60_000;
    this.counts.set(bound, (this.counts.get(bound) ?? 0) + 1);
    this.requests += 1;
    if (statusCode >= 500) this.serverErrors += 1;
  }

  /** Publishes what was recorded since the last flush. Errors go to `onError`; the data is dropped. */
  async flush() {
    const counts = this.counts;
    const requests = this.requests;
    const serverErrors = this.serverErrors;
    this.counts = new Map();
    this.requests = 0;
    this.serverErrors = 0;

    const base = {
      Dimensions: [{ Name: 'Environment', Value: this.environment }],
      Timestamp: this.now(),
    };
    const data: MetricDatum[] = [];
    if (requests > 0) {
      const bounds = [...counts.keys()].sort((a, b) => a - b);
      data.push(
        {
          ...base,
          MetricName: METRIC.latency,
          Unit: 'Milliseconds',
          Values: bounds,
          Counts: bounds.map((bound) => counts.get(bound) ?? 0),
        },
        { ...base, MetricName: METRIC.requests, Unit: 'Count', Value: requests },
        { ...base, MetricName: METRIC.serverErrors, Unit: 'Count', Value: serverErrors },
      );
    }
    try {
      data.push({
        ...base,
        MetricName: METRIC.queueBacklog,
        Unit: 'Count',
        Value: await this.queueBacklog(),
      });
    } catch (error) {
      this.onError(error);
    }
    if (data.length === 0) return;
    try {
      await this.sink.put(METRICS_NAMESPACE, data);
    } catch (error) {
      this.onError(error);
    }
  }
}
