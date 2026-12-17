// The Jest reporters and the report:logs script, with the folders of the run in a temporary directory.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const RUN_ID = 'unit-run';

// loads a module with config.paths pointing to a new temporary folder
function loadWithTempPaths(modulePath) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reporters-'));
  const paths = { root, logs: path.join(root, 'logs'), reports: path.join(root, 'reports') };
  let loaded;
  jest.isolateModules(() => {
    jest.doMock('../../utils/env', () => ({ config: { env: 'unit', paths } }));
    loaded = require(modulePath);
  });
  return { loaded, paths };
}

const writeRunLog = (paths, runId = RUN_ID) => {
  fs.mkdirSync(path.join(paths.logs, runId), { recursive: true });
  const line = {
    timestamp: '2026-11-29 10:00:00.000',
    level: 'http',
    message: 'POST me -> 200 (40 ms)',
    meta: { duration: 40 }
  };
  fs.writeFileSync(path.join(paths.logs, runId, 'worker-1.log'), `${JSON.stringify(line)}\n`);
};

const jestResults = (root) => ({
  startTime: Date.now() - 2000,
  numRuntimeErrorTestSuites: 0,
  testResults: [
    {
      testFilePath: path.join(root, 'tests', 'items', 'read-item.test.js'),
      displayName: { name: 'regression' },
      perfStats: { start: 0, end: 1500 },
      testResults: [
        {
          title: 'TC-ITEMS-002',
          fullName: 'Items TC-ITEMS-002',
          status: 'passed',
          failureMessages: [],
          duration: 900
        }
      ]
    }
  ]
});

describe('Reporters', () => {
  const saved = { ...process.env };
  let stdout;

  beforeEach(() => {
    process.env.RUN_ID = RUN_ID;
    delete process.env.GITHUB_STEP_SUMMARY;
    stdout = jest.spyOn(process.stdout, 'write').mockImplementation(() => true);
  });

  afterEach(() => {
    process.env = { ...saved };
    jest.restoreAllMocks();
  });

  test('LogReporter writes the log report of the run when Jest ends', () => {
    const { loaded: LogReporter, paths } = loadWithTempPaths('../reporting/log-reporter');
    writeRunLog(paths);

    new LogReporter().onRunComplete([], jestResults(paths.root));

    expect(fs.existsSync(path.join(paths.reports, `log-report-${RUN_ID}.html`))).toBe(true);
    expect(stdout).toHaveBeenCalledWith(expect.stringContaining('(1 log lines, 1 tests)'));
  });

  test('SummaryReporter writes the summary, adds a row to the history and fills the GitHub job summary', () => {
    const { loaded: SummaryReporter, paths } = loadWithTempPaths('../reporting/summary-reporter');
    const jobSummary = path.join(paths.root, 'step-summary.md');
    process.env.GITHUB_STEP_SUMMARY = jobSummary;
    fs.mkdirSync(paths.reports, { recursive: true });

    new SummaryReporter().onRunComplete([], jestResults(paths.root));

    const markdown = fs.readFileSync(path.join(paths.reports, `summary-${RUN_ID}.md`), 'utf8');
    expect(markdown).toContain(
      '| Items | Santiago Saavedra | regression | 1 | 1 | 0 | 0 | 0 | 2 s |'
    );
    expect(fs.readFileSync(jobSummary, 'utf8')).toBe(markdown);
    expect(
      fs.readFileSync(path.join(paths.reports, 'history.csv'), 'utf8').trim().split('\n')
    ).toHaveLength(2);
  });

  test('SummaryReporter does not write a job summary outside GitHub Actions', () => {
    const { loaded: SummaryReporter, paths } = loadWithTempPaths('../reporting/summary-reporter');
    fs.mkdirSync(paths.reports, { recursive: true });
    new SummaryReporter().onRunComplete([], jestResults(paths.root));
    expect(fs.existsSync(path.join(paths.root, 'step-summary.md'))).toBe(false);
    expect(stdout).toHaveBeenCalledWith(expect.stringContaining('(passed, pass rate 100%)'));
  });

  test('report:logs rebuilds the report of the last run, or of the run that is given', () => {
    const {
      loaded: { rebuild, latestRun },
      paths
    } = loadWithTempPaths('../reporting/build-log-report');
    writeRunLog(paths, '2026-11-28-10-00-00');
    writeRunLog(paths, '2026-11-29-10-00-00');

    expect(latestRun()).toBe('2026-11-29-10-00-00');
    expect(rebuild().file).toBe(path.join(paths.reports, 'log-report-2026-11-29-10-00-00.html'));
    expect(rebuild('2026-11-28-10-00-00').logs).toBe(1);
  });

  test('report:logs without logs returns null', () => {
    const {
      loaded: { rebuild, latestRun }
    } = loadWithTempPaths('../reporting/build-log-report');
    expect(latestRun()).toBeUndefined();
    expect(rebuild()).toBeNull();
  });
});
