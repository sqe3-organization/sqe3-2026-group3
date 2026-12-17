const fs = require('node:fs');
const path = require('node:path');
const { logger, runId, runDir } = require('../logger');
const { config } = require('../../utils/env');

const logFile = () => path.join(runDir, `worker-${process.env.JEST_WORKER_ID || '1'}.log`);
const lastLines = (count) =>
  fs
    .readFileSync(logFile(), 'utf8')
    .trim()
    .split('\n')
    .slice(-count)
    .map((line) => JSON.parse(line));

describe('Logger', () => {
  let outside;

  beforeAll(() => {
    logger.info('[precondition] outside of a test');
    outside = lastLines(1)[0];
  });

  test('a log written in beforeAll has the file but not a test name', () => {
    expect(outside.file).toBe('core/__tests__/logger.test.js');
    expect(outside.test).toBe('');
  });

  test('the log folder of the run is logs/<runId>', () => {
    expect(runDir).toBe(path.join(config.paths.logs, runId));
    expect(fs.existsSync(runDir)).toBe(true);
  });

  test('each log is one JSON line with the level, the message and the machine', () => {
    logger.info('Item 123 created');
    const [line] = lastLines(1);
    expect(line).toMatchObject({ level: 'info', message: 'Item 123 created', pid: process.pid });
    expect(line.timestamp).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3}$/);
    expect(line.host).toBeTruthy();
  });

  test('the line has the test file and the test name that is running', () => {
    logger.info('inside a test');
    const [line] = lastLines(1);
    expect(line.file).toBe('core/__tests__/logger.test.js');
    expect(line.test).toBe('Logger the line has the test file and the test name that is running');
  });

  test('extra data goes in meta', () => {
    logger.http('POST create_item -> 200 (10 ms)', { status: 200, duration: 10 });
    const [line] = lastLines(1);
    expect(line.meta).toEqual({ status: 200, duration: 10 });
  });

  test('without RUN_ID and JEST_WORKER_ID the logger creates its own run id and uses worker 1', () => {
    const saved = { ...process.env };
    delete process.env.RUN_ID;
    delete process.env.JEST_WORKER_ID;
    let fresh;
    jest.isolateModules(() => {
      fresh = require('../logger');
    });
    process.env = saved;
    expect(fresh.runId).toMatch(/^\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}$/);
    fresh.logger.info('fresh logger');
    const lines = fs
      .readFileSync(path.join(fresh.runDir, 'worker-1.log'), 'utf8')
      .trim()
      .split('\n');
    expect(JSON.parse(lines.at(-1))).toMatchObject({ worker: '1', message: 'fresh logger' });
  });

  test('debug is written because the unit environment uses the debug level', () => {
    logger.debug('a debug line');
    expect(lastLines(1)[0]).toMatchObject({ level: 'debug', message: 'a debug line' });
  });
});
