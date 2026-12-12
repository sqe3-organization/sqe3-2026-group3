const fs = require('node:fs');
const path = require('node:path');
const { itemsApi } = require('../../main/api/items-api');
const { itemsPerformanceApi } = require('../../main/api/items-performance-api');
const { measureLoad, checkThresholds } = require('../../core/performance');
const { uniqueName } = require('../../core/fake-data');
const { logger } = require('../../core/logger');
const { config } = require('../../utils/env');
const { wait } = require('../../utils/wait');
const { createContext } = require('../support/context');
const { useTestBoard } = require('../support/hooks');

const ctx = createContext();
const SEED_ITEMS = Number(process.env.PERF_SEED_ITEMS || 20);
const SEED_TIMEOUT = 300000;
const load = {
  requests: Number(process.env.PERF_REQUESTS || config.performance.requests),
  concurrency: Number(process.env.PERF_CONCURRENCY || config.performance.concurrency),
};
const HEADER = '| Query | Requests | Concurrency | Avg size (bytes) | rps | avg ms | p50 ms | p95 ms | max ms | errors | status |\n'
  + '|---|---|---|---|---|---|---|---|---|---|---|';
const rows = [];

const average = (values) => Math.round(values.reduce((sum, value) => sum + value, 0) / (values.length || 1));
const statusText = (codes) => Object.entries(codes).map(([code, count]) => `${code}: ${count}`).join(', ');
const toRow = (name, stats, size) => `| ${name} | ${stats.requests} | ${stats.concurrency} | ${size} | ${stats.rps} | ${stats.avg} `
  + `| ${stats.p50} | ${stats.p95} | ${stats.max} | ${stats.errorRate}% | ${statusText(stats.statusCodes)} |`;

describe(`Performance of Items read queries (${load.requests} requests, ${load.concurrency} at a time)`, () => {
  useTestBoard(ctx);

  beforeAll(async () => {
    for (let index = 0; index < SEED_ITEMS; index += 1) {
      const { id } = await itemsApi.create(ctx.boards.id, uniqueName('perf item'), { text: 'Performance seed' });
      if (!ctx.items.id) ctx.items = { id };
    }
    expect(ctx.items.id).toBeTruthy();
    await wait(config.delayBetweenTestsMs);
  }, SEED_TIMEOUT);

  afterAll(() => {
    const file = path.join(config.paths.reports, `performance-items-${process.env.RUN_ID}.md`);
    const title = `# Performance of Items - run ${process.env.RUN_ID}`;
    const seed = `Board with ${SEED_ITEMS} items, ${load.requests} requests per query, ${load.concurrency} at a time.`;
    fs.mkdirSync(config.paths.reports, { recursive: true });
    fs.writeFileSync(file, [title, '', seed, '', HEADER, ...rows, ''].join('\n'));
    logger.info(`Items performance report: ${file}`);
  });

  test.each(itemsPerformanceApi.queries)('PERF-ITEMS-%s: p95 and error rate are under the limits', async (query) => {
    const sizes = [];
    const send = async () => {
      const res = await itemsPerformanceApi.send(query, { boardId: ctx.boards.id, itemId: ctx.items.id });
      sizes.push(res.size);
      return res;
    };
    const stats = await measureLoad({ ...load, send });
    rows.push(toRow(query, stats, average(sizes)));
    logger.info(`perf items ${query}: ${JSON.stringify({ ...stats, avgSize: average(sizes) })}`);
    await wait(config.delayBetweenTestsMs);
    expect(checkThresholds(stats, config.performance)).toEqual([]);
  }, SEED_TIMEOUT);
});
