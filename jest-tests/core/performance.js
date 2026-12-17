// Performance measurement for the API tests (Lab 7).
// Jest has no load generator, so this sends a fixed number of requests with a limit of requests in flight
// (concurrency) and returns the numbers that Postman and k6 also report: avg, percentiles, rps and errors.
// It does not know monday.com: the request comes as a function from the business layer.

// value under which the given percent of the sorted durations are (nearest rank)
function percentile(sorted, percent) {
  if (!sorted.length) return 0;
  const rank = Math.ceil((percent / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(rank, 1)) - 1];
}

// send(): async function that returns { status, duration } and may also have isError (for example GraphQL errors)
async function measureLoad({ requests, concurrency, send }) {
  if (!(requests > 0) || !(concurrency > 0))
    throw new Error('requests and concurrency must be more than 0');
  const samples = [];
  let next = 0;
  const started = Date.now();
  const worker = async () => {
    while (next < requests) {
      next += 1;
      const begin = Date.now();
      try {
        const res = await send();
        const error = res.status >= 400 || Boolean(res.isError);
        samples.push({ status: res.status, duration: res.duration ?? Date.now() - begin, error });
      } catch (error) {
        samples.push({ status: error.code ?? 'error', duration: Date.now() - begin, error: true });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, requests) }, worker));
  return summarize(samples, Date.now() - started, concurrency);
}

function summarize(samples, elapsedMs, concurrency) {
  const sorted = samples.map((s) => s.duration).sort((a, b) => a - b);
  const total = sorted.reduce((sum, d) => sum + d, 0);
  const errors = samples.filter((s) => s.error).length;
  const statusCodes = {};
  for (const s of samples) statusCodes[s.status] = (statusCodes[s.status] ?? 0) + 1;
  return {
    requests: samples.length,
    concurrency,
    elapsedMs,
    rps: Math.round((samples.length / (elapsedMs / 1000)) * 10) / 10,
    avg: Math.round(total / (sorted.length || 1)),
    min: sorted[0] ?? 0,
    p50: percentile(sorted, 50),
    p90: percentile(sorted, 90),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99),
    max: sorted.at(-1) ?? 0,
    errors,
    errorRate: Math.round((errors / (samples.length || 1)) * 1000) / 10,
    statusCodes
  };
}

// thresholds: { p95Ms, avgMs, errorRatePct } (any of them). Returns the list of the ones that were passed.
function checkThresholds(stats, thresholds = {}) {
  const broken = [];
  if (thresholds.p95Ms !== undefined && stats.p95 > thresholds.p95Ms)
    broken.push(`p95 ${stats.p95} ms > ${thresholds.p95Ms} ms`);
  if (thresholds.avgMs !== undefined && stats.avg > thresholds.avgMs)
    broken.push(`avg ${stats.avg} ms > ${thresholds.avgMs} ms`);
  if (thresholds.errorRatePct !== undefined && stats.errorRate > thresholds.errorRatePct) {
    broken.push(`error rate ${stats.errorRate}% > ${thresholds.errorRatePct}%`);
  }
  return broken;
}

const toMarkdownRow = (name, s) =>
  `| ${name} | ${s.requests} | ${s.concurrency} | ${s.rps} | ${s.avg} | ${s.p50} | ${s.p95} | ${s.max} | ${s.errorRate}% | ${Object.entries(
    s.statusCodes
  )
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ')} |`;
const MARKDOWN_HEADER =
  '| Request | Requests | Concurrency | rps | avg ms | p50 ms | p95 ms | max ms | errors | status |\n|---|---|---|---|---|---|---|---|---|---|';

module.exports = {
  measureLoad,
  summarize,
  percentile,
  checkThresholds,
  toMarkdownRow,
  MARKDOWN_HEADER
};
