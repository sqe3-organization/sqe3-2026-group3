// Fail fast environment: after the first real failure the next tests and describe blocks are skipped.
const FailFastEnvironment = require('../fail-fast-environment');

const makeEnv = (options = {}) => new FailFastEnvironment(
  { projectConfig: { testEnvironmentOptions: options }, globalConfig: {} },
  { console, docblockPragmas: {}, testPath: __filename },
);
const testEvent = (extra = {}) => ({ name: 't', errors: [], failing: false, mode: undefined, ...extra });

describe('FailFastEnvironment', () => {
  const saved = process.env.FAIL_FAST;
  afterEach(() => { process.env.FAIL_FAST = saved; delete process.env.FAIL_FAST; });

  test('off by default: a failure does not skip anything', async () => {
    const env = makeEnv();
    await env.handleTestEvent({ name: 'test_done', test: testEvent({ errors: ['x'] }) });
    const next = testEvent();
    await env.handleTestEvent({ name: 'test_start', test: next });
    expect(next.mode).toBeUndefined();
  });

  test('after a failed test the next tests and describe blocks are skipped', async () => {
    const env = makeEnv({ failFast: true });
    const before = testEvent();
    await env.handleTestEvent({ name: 'test_start', test: before });
    expect(before.mode).toBeUndefined();
    await env.handleTestEvent({ name: 'test_done', test: testEvent({ name: 'first', errors: ['x'] }) });
    const next = testEvent();
    const block = { mode: undefined };
    await env.handleTestEvent({ name: 'test_start', test: next });
    await env.handleTestEvent({ name: 'run_describe_start', describeBlock: block });
    expect([next.mode, block.mode, env.failedTest]).toEqual(['skip', 'skip', 'first']);
  });

  test('a known bug (test.failing) does not stop the run, a failed hook does', async () => {
    process.env.FAIL_FAST = 'true';
    const env = makeEnv();
    await env.handleTestEvent({ name: 'test_done', test: testEvent({ errors: ['bug'], failing: true }) });
    expect(env.failedTest).toBeNull();
    await env.handleTestEvent({ name: 'hook_failure', hook: { type: 'beforeAll' } });
    expect(env.failedTest).toBe('beforeAll hook');
  });
});
