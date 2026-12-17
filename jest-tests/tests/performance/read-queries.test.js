// Performance of monday.com read queries (Lab 7). Each query is sent PERF_REQUESTS times with PERF_CONCURRENCY
// requests in flight. The thresholds come from config.performance. Only queries, so nothing is created.
//   npm run test:performance                                  -> 30 requests, 3 at a time
//   PERF_REQUESTS=60 PERF_CONCURRENCY=10 npm run test:performance -> another load
const fs = require('node:fs');
const path = require('node:path');
const { performanceApi } = require('../../main/api/performance-api');
const {
  measureLoad,
  checkThresholds,
  toMarkdownRow,
  MARKDOWN_HEADER
} = require('../../core/performance');
const { logger } = require('../../core/logger');
const { config } = require('../../utils/env');
const { wait } = require('../../utils/wait');

const load = {
  requests: Number(process.env.PERF_REQUESTS || config.performance.requests),
  concurrency: Number(process.env.PERF_CONCURRENCY || config.performance.concurrency)
};
const rows = [];

describe(`Performance of read queries (${load.requests} requests, ${load.concurrency} at a time)`, () => {
  afterAll(() => {
    const file = path.join(config.paths.reports, `performance-${process.env.RUN_ID}.md`);
    fs.mkdirSync(config.paths.reports, { recursive: true });
    fs.writeFileSync(
      file,
      [`# Performance - run ${process.env.RUN_ID}`, '', MARKDOWN_HEADER, ...rows, ''].join('\n')
    );
    logger.info(`Performance report: ${file}`);
  });

  test.each(performanceApi.queries)(
    'PERF-%s: p95 and error rate are under the limits',
    async (query) => {
      const stats = await measureLoad({ ...load, send: () => performanceApi.send(query) });
      rows.push(toMarkdownRow(query, stats));
      logger.info(`perf ${query}: ${JSON.stringify(stats)}`);
      await wait(config.delayBetweenTestsMs);
      expect(checkThresholds(stats, config.performance)).toEqual([]);
    }
  );
});
