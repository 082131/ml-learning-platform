// Back-of-the-envelope capacity estimate: traffic → QPS → replicas (Little's law), and logs → storage.

export interface EstimateInput {
  /** Daily active users, in millions. */
  dauMillions: number;
  requestsPerUser: number;
  /** Peak QPS ÷ average QPS. */
  peakFactor: number;
  /** Time one replica spends on one request, in milliseconds. */
  latencyMs: number;
  /** Requests one replica handles at the same time. */
  concurrency: number;
  /** The share of a replica's capacity we plan to use at peak (headroom for spikes and failures). */
  utilization: number;
  /** Bytes logged per request (features, prediction, outcome). */
  logBytes: number;
  retentionDays: number;
}

export interface EstimateResult {
  requestsPerDay: number;
  avgQps: number;
  peakQps: number;
  replicaQps: number;
  replicas: number;
  logBytesPerDay: number;
  storageBytes: number;
}

export const SECONDS_PER_DAY = 86_400;

export function estimate(i: EstimateInput): EstimateResult {
  const requestsPerDay = i.dauMillions * 1e6 * i.requestsPerUser;
  const avgQps = requestsPerDay / SECONDS_PER_DAY;
  const peakQps = avgQps * i.peakFactor;
  // Little's law: throughput = requests in flight ÷ time per request.
  const replicaQps = i.concurrency / (i.latencyMs / 1000);
  const replicas = Math.ceil(peakQps / (replicaQps * i.utilization));
  const logBytesPerDay = requestsPerDay * i.logBytes;
  return { requestsPerDay, avgQps, peakQps, replicaQps, replicas, logBytesPerDay, storageBytes: logBytesPerDay * i.retentionDays };
}

/** "400 GB", "36 TB": decimal units, as cloud storage is priced. */
export function bytes(n: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  let u = 0;
  while (n >= 1000 && u < units.length - 1) {
    n /= 1000;
    u++;
  }
  return `${n >= 100 ? Math.round(n) : Number(n.toFixed(1))} ${units[u]}`;
}
