import type { MetricDatum } from '@aws-sdk/client-cloudwatch';
import { describe, expect, it } from 'vitest';
import { METRIC, METRICS_NAMESPACE, MetricsReporter, type MetricsSink } from './metrics';

class FakeSink implements MetricsSink {
  readonly batches: { namespace: string; data: MetricDatum[] }[] = [];
  fail = false;

  async put(namespace: string, data: MetricDatum[]) {
    if (this.fail) throw new Error('AccessDenied');
    this.batches.push({ namespace, data });
  }
}

const find = (data: MetricDatum[], name: string): MetricDatum => {
  const datum = data.find((d) => d.MetricName === name);
  if (!datum) throw new Error(`no ${name} datum`);
  return datum;
};
const batch = (sink: FakeSink, index: number) => {
  const found = sink.batches[index];
  if (!found) throw new Error(`no batch ${index}`);
  return found;
};

function setup(backlog: () => Promise<number> = async () => 7) {
  const sink = new FakeSink();
  const errors: unknown[] = [];
  const reporter = new MetricsReporter(sink, 'staging', backlog, (error) => errors.push(error));
  return { sink, errors, reporter };
}

describe('MetricsReporter', () => {
  it('publishes the latency distribution, request and 5xx counts and the queue backlog', async () => {
    const { sink, reporter } = setup();
    reporter.record(4, 200);
    reporter.record(4.5, 200);
    reporter.record(180, 200);
    reporter.record(900, 503);
    await reporter.flush();

    expect(sink.batches).toHaveLength(1);
    const { namespace, data } = batch(sink, 0);
    expect(namespace).toBe(METRICS_NAMESPACE);
    const latency = find(data, METRIC.latency);
    // Each sample is reported as the upper bound of its bucket.
    expect(latency.Values).toEqual([5, 200, 1_000]);
    expect(latency.Counts).toEqual([2, 1, 1]);
    expect(latency.Unit).toBe('Milliseconds');
    expect(find(data, METRIC.requests).Value).toBe(4);
    expect(find(data, METRIC.serverErrors).Value).toBe(1);
    expect(find(data, METRIC.queueBacklog).Value).toBe(7);
    expect(latency.Dimensions).toEqual([{ Name: 'Environment', Value: 'staging' }]);
  });

  it('starts each interval from zero and still reports the backlog when idle', async () => {
    const { sink, reporter } = setup();
    reporter.record(10, 200);
    await reporter.flush();
    await reporter.flush();
    expect(sink.batches).toHaveLength(2);
    expect(batch(sink, 1).data.map((d) => d.MetricName)).toEqual([METRIC.queueBacklog]);
  });

  it('caps the histogram below the 150 values CloudWatch accepts', async () => {
    const { sink, reporter } = setup();
    for (let ms = 0; ms < 200_000; ms += 7) reporter.record(ms, 200);
    await reporter.flush();
    expect(find(batch(sink, 0).data, METRIC.latency).Values?.length).toBeLessThan(150);
  });

  it('reports failures without throwing and keeps publishing what it can', async () => {
    const failing = setup(async () => Promise.reject(new Error('valkey down')));
    failing.reporter.record(10, 200);
    await failing.reporter.flush();
    expect(failing.errors).toHaveLength(1);
    expect(batch(failing.sink, 0).data.map((d) => d.MetricName)).not.toContain(METRIC.queueBacklog);

    const denied = setup();
    denied.sink.fail = true;
    denied.reporter.record(10, 200);
    await expect(denied.reporter.flush()).resolves.toBeUndefined();
    expect(denied.errors).toHaveLength(1);
  });
});
