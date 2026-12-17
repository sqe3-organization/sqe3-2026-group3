// Performance measurement: requests in flight, percentiles, errors and thresholds (no network).
const { measureLoad, percentile, checkThresholds, toMarkdownRow } = require('../performance');

const sleep = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

describe('performance', () => {
  test('percentile uses the nearest rank of the sorted durations', () => {
    const sorted = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    expect([
      percentile(sorted, 50),
      percentile(sorted, 90),
      percentile(sorted, 95),
      percentile(sorted, 100)
    ]).toEqual([50, 90, 100, 100]);
    expect(percentile([], 95)).toBe(0);
  });

  test('sends the given number of requests and never more than the concurrency at the same time', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const send = async () => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await sleep(5);
      inFlight -= 1;
      return { status: 200, duration: 5 };
    };
    const stats = await measureLoad({ requests: 12, concurrency: 3, send });
    expect([stats.requests, maxInFlight, stats.errors, stats.statusCodes]).toEqual([
      12,
      3,
      0,
      { 200: 12 }
    ]);
    expect(stats.p95).toBe(5);
    expect(stats.rps).toBeGreaterThan(0);
  });

  test('429, GraphQL errors and network errors count as errors', async () => {
    const answers = [
      { status: 200, duration: 10 },
      { status: 429, duration: 2 },
      { status: 200, duration: 8, isError: true }
    ];
    let call = 0;
    const send = async () => {
      call += 1;
      if (call === 4) throw Object.assign(new Error('socket hang up'), { code: 'ECONNRESET' });
      return answers[call - 1];
    };
    const stats = await measureLoad({ requests: 4, concurrency: 1, send });
    expect([stats.errors, stats.errorRate]).toEqual([3, 75]);
    expect(stats.statusCodes).toEqual({ 200: 2, 429: 1, ECONNRESET: 1 });
  });

  test('wrong arguments are rejected', async () => {
    await expect(measureLoad({ requests: 0, concurrency: 1, send: jest.fn() })).rejects.toThrow(
      'more than 0'
    );
  });

  test('thresholds return what was passed', () => {
    const stats = { p95: 900, avg: 400, errorRate: 10 };
    expect(checkThresholds(stats, { p95Ms: 1000, avgMs: 500, errorRatePct: 0 })).toEqual([
      'error rate 10% > 0%'
    ]);
    expect(checkThresholds(stats, { p95Ms: 800 })).toEqual(['p95 900 ms > 800 ms']);
    expect(checkThresholds(stats, { avgMs: 300 })).toEqual(['avg 400 ms > 300 ms']);
    expect(checkThresholds(stats)).toEqual([]);
  });

  test('a markdown row has the main numbers', () => {
    const row = toMarkdownRow('me', {
      requests: 2,
      concurrency: 1,
      rps: 3,
      avg: 4,
      p50: 4,
      p95: 5,
      max: 5,
      errorRate: 0,
      statusCodes: { 200: 2 }
    });
    expect(row).toBe('| me | 2 | 1 | 3 | 4 | 4 | 5 | 5 | 0% | 200: 2 |');
  });
});
