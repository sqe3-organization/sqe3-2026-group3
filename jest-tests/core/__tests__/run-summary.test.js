const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  areaOf,
  bugIdOf,
  buildSummary,
  toMarkdown,
  readHistory,
  appendHistory,
  HISTORY_HEADER
} = require('../reporting/run-summary');

const ROOT = path.join(os.tmpdir(), 'framework');
const features = {
  items: { feature: 'Items', owner: 'Santiago Saavedra' },
  'column-values': { feature: 'Column values', owner: 'Samuel Achi' }
};

const testResult = (title, status, extra = {}) => ({
  title,
  fullName: `Suite ${title}`,
  status,
  failureMessages: [],
  ...extra
});
const file = (relative, tests, extra = {}) => ({
  testFilePath: path.join(ROOT, ...relative.split('/')),
  displayName: { name: 'regression' },
  perfStats: { start: 1000, end: 4000 },
  testResults: tests,
  ...extra
});
const results = (files) => ({
  startTime: Date.now() - 5000,
  numRuntimeErrorTestSuites: 0,
  testResults: files
});

describe('Run summary', () => {
  test('areaOf uses the folder of the feature or the layer', () => {
    expect(areaOf(path.join(ROOT, 'tests', 'items', 'create-item.test.js'), ROOT)).toBe('items');
    expect(areaOf(path.join(ROOT, 'tests', 'setup.test.js'), ROOT)).toBe('setup');
    expect(areaOf(path.join(ROOT, 'core', '__tests__', 'logger.test.js'), ROOT)).toBe('core');
  });

  test('bugIdOf reads the id between brackets', () => {
    expect(bugIdOf('TC-COLVAL-018: 29 Feb [BUG-01]')).toBe('BUG-01');
    expect(bugIdOf('Step 7 [BUG-ITEMS-02]')).toBe('BUG-ITEMS-02');
    expect(bugIdOf('no bug')).toBe('no id');
  });

  test('counts by area with the owner of features.json', () => {
    const summary = buildSummary(
      results([
        file('tests/items/a.test.js', [
          testResult('one', 'passed'),
          testResult('two', 'failed', {
            failureMessages: ['\u001b[31mexpected 1\u001b[39m\n at x']
          })
        ]),
        file('tests/column-values/b.test.js', [
          testResult('three', 'passed'),
          testResult('four', 'skipped')
        ])
      ]),
      { root: ROOT, features, env: 'unit', runId: 'r1' }
    );

    expect(summary.status).toBe('failed');
    expect(
      summary.areas.map((a) => [a.feature, a.owner, a.tests, a.passed, a.failed, a.skipped])
    ).toEqual([
      ['Items', 'Santiago Saavedra', 2, 1, 1, 0],
      ['Column values', 'Samuel Achi', 2, 1, 0, 1]
    ]);
    expect(summary.total).toMatchObject({
      tests: 4,
      passed: 2,
      failed: 1,
      skipped: 1,
      passRate: 66.7
    });
    expect(summary.failures).toEqual([{ area: 'items', name: 'Suite two', message: 'expected 1' }]);
  });

  test('a test.failing that passes is a known bug, if its steps pass the bug may be fixed, other errors are shown', () => {
    const summary = buildSummary(
      results([
        file('tests/column-values/b.test.js', [
          testResult('TC-COLVAL-018 [BUG-01]', 'passed', { failing: true }),
          testResult('TC-COLVAL-019 [BUG-02]', 'failed', {
            failing: true,
            failureMessages: [
              'Failing test passed even though it was supposed to fail. Remove `.failing` to remove error.'
            ]
          }),
          testResult('Step 7 [BUG-ITEMS-02]', 'failed', {
            failing: true,
            failureMessages: ['Error: read ECONNRESET\n at beforeAll']
          })
        ])
      ]),
      { root: ROOT, features }
    );

    expect(summary.knownBugs).toEqual([
      { area: 'column-values', bug: 'BUG-01', name: 'Suite TC-COLVAL-018 [BUG-01]' }
    ]);
    expect(summary.failures.map((f) => f.message)).toEqual([
      'test.failing passed: check if the bug was fixed',
      'Error: read ECONNRESET'
    ]);
  });

  test('a file that cannot run counts as a failure', () => {
    const summary = buildSummary(
      results([
        file('tests/items/broken.test.js', [], { testExecError: { message: 'Cannot find module' } })
      ]),
      { root: ROOT, features }
    );
    expect(summary.status).toBe('failed');
    expect(summary.total).toMatchObject({ tests: 1, failed: 1, passRate: 0 });
    expect(summary.failures).toEqual([
      { area: 'items', name: 'broken.test.js', message: 'Cannot find module' }
    ]);
  });

  test('toMarkdown has the table by area, the known bugs and the last runs', () => {
    const summary = buildSummary(
      results([
        file('tests/column-values/b.test.js', [
          testResult('x [BUG-01]', 'passed', { failing: true }),
          testResult('y', 'passed')
        ])
      ]),
      { root: ROOT, features, env: 'ci', runId: 'r2' }
    );
    const markdown = toMarkdown(summary, [
      {
        runId: 'r1',
        env: 'ci',
        projects: 'regression',
        tests: 2,
        failed: 0,
        knownBugs: 1,
        passRate: 100,
        durationSec: 9
      }
    ]);

    expect(markdown).toContain('## API tests - run r2');
    expect(markdown).toContain('**PASSED** | env ci | regression');
    expect(markdown).toContain(
      '| Column values | Samuel Achi | regression | 2 | 2 | 0 | 0 | 1 | 3 s |'
    );
    expect(markdown).toContain('- column-values BUG-01: 1 test(s)');
    expect(markdown).toContain('| r1 | ci | regression | 2 | 0 | 1 | 100% | 9 s |');
  });

  test('appendHistory creates the CSV with the header and adds one row per run', () => {
    const csv = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'history-')), 'history.csv');
    const summary = buildSummary(
      results([file('tests/items/a.test.js', [testResult('one', 'passed')])]),
      { root: ROOT, features, env: 'unit', runId: 'r1' }
    );

    appendHistory(csv, summary);
    const history = appendHistory(csv, { ...summary, runId: 'r2' });

    expect(fs.readFileSync(csv, 'utf8').split('\n')[0]).toBe(HISTORY_HEADER);
    expect(history.map((h) => h.runId)).toEqual(['r1', 'r2']);
    expect(history[1]).toMatchObject({
      env: 'unit',
      projects: 'regression',
      tests: '1',
      passed: '1',
      failed: '0'
    });
    expect(readHistory(path.join(os.tmpdir(), 'no-history.csv'))).toEqual([]);
  });
});
