// The launch design targets from docs/specs/product-spec.md ("Capacity" and "Speed"):
//   500 concurrent users, 1,000 open chat connections, about 50 API requests per second at peak,
//   API p95 under 300 ms for feed, search and listing reads, chat delivery under 1 s.
// The spec gives no budget for chat writes over REST or for the error rate; those two are ours.
export const BUDGET = {
  readP95Ms: 300,
  chatDeliveryMs: 1000,
  chatRestWriteP95Ms: 500,
  /** Share of requests that may fail (5xx, timeouts, unexpected 4xx). */
  maxFailedRate: 0.01,
  peakRps: 50,
  chatConnections: 1000,
};
