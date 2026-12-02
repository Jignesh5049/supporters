import fp from 'fastify-plugin';
import { QUEUE } from '../jobs/worker';
import { CloudWatchSink, MetricsReporter, type MetricsSink } from '../lib/metrics';

export const METRICS_INTERVAL_MS = 60_000;
/** Probes arrive every few seconds and say nothing about what users experience. */
const IGNORED_PATHS = new Set(['/health', '/ready']);

interface MetricsOptions {
  /** Tests: stands in for CloudWatch. */
  sink?: MetricsSink;
  intervalMs?: number;
}

/**
 * Application metrics for the CloudWatch alarms (backend spec, Observability): request latency
 * distribution, request and 5xx counts, and the queue backlog. Registered only when enabled
 * (METRICS_ENABLED, on by default in staging and production).
 */
export const metricsPlugin = fp<MetricsOptions>(
  async (app, options) => {
    const sink = options.sink ?? new CloudWatchSink(app.env.METRICS_REGION);
    const reporter = new MetricsReporter(
      sink,
      app.env.NODE_ENV,
      async () => {
        // BullMQ keeps each queue's waiting jobs in a Valkey list (the same count /ready uses).
        const names = Object.values(QUEUE).filter((name) => name !== QUEUE.deadLetter);
        const lengths = await Promise.all(
          names.map((name) => app.valkey.llen(`bull:${name}:wait`)),
        );
        return lengths.reduce((sum, length) => sum + length, 0);
      },
      (error) => app.log.warn({ err: error }, 'publishing metrics failed'),
    );

    app.addHook('onResponse', async (request, reply) => {
      if (IGNORED_PATHS.has(request.url)) return;
      reporter.record(reply.elapsedTime, reply.statusCode);
    });

    const timer = setInterval(
      () => void reporter.flush(),
      options.intervalMs ?? METRICS_INTERVAL_MS,
    );
    timer.unref();
    app.addHook('onClose', async () => {
      clearInterval(timer);
      await reporter.flush();
    });
  },
  { name: 'metrics', dependencies: ['env', 'valkey'] },
);
