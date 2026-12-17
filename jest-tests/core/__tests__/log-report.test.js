const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { buildLogReport, readLogs, requestStats } = require('../reporting/log-report');

const tempDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'log-report-'));
const writeLog = (dir, file, lines) =>
  fs.writeFileSync(path.join(dir, file), lines.map((l) => JSON.stringify(l)).join('\n'));

describe('Log report', () => {
  test('readLogs joins the files of all the workers sorted by time', () => {
    const dir = tempDir();
    writeLog(dir, 'worker-1.log', [
      { timestamp: '2026-11-29 10:00:02.000', level: 'info', message: 'b' }
    ]);
    writeLog(dir, 'worker-2.log', [
      { timestamp: '2026-11-29 10:00:01.000', level: 'info', message: 'a' }
    ]);
    fs.writeFileSync(path.join(dir, 'notes.txt'), 'not a log');
    expect(readLogs(dir).map((log) => log.message)).toEqual(['a', 'b']);
  });

  test('readLogs returns an empty list when the folder does not exist', () => {
    expect(readLogs(path.join(os.tmpdir(), 'no-logs-here'))).toEqual([]);
  });

  test('requestStats without requests gives zeros', () => {
    expect(requestStats([{ level: 'info' }])).toEqual({ count: 0, avg: 0, p95: 0, max: 0 });
  });

  test('requestStats p95 is the value under which 95% of the requests are', () => {
    const logs = Array.from({ length: 20 }, (_, i) => ({
      level: 'http',
      meta: { duration: (i + 1) * 10 }
    }));
    expect(requestStats(logs)).toEqual({ count: 20, avg: 105, p95: 190, max: 200 });
  });

  test('buildLogReport writes the HTML with the tests, the counts and escaped messages', () => {
    const runDir = tempDir();
    const reportsDir = tempDir();
    writeLog(runDir, 'worker-1.log', [
      {
        timestamp: '2026-11-29 10:00:01.000',
        level: 'http',
        message: 'POST me -> 200 (50 ms)',
        meta: { duration: 50 },
        test: 'Suite ok'
      },
      {
        timestamp: '2026-11-29 10:00:02.000',
        level: 'warn',
        message: '<b>slow</b>',
        test: 'Suite ok'
      }
    ]);
    const testResults = [
      {
        testResults: [{ fullName: 'Suite ok', status: 'passed', duration: 60, failureMessages: [] }]
      }
    ];

    const report = buildLogReport({ runId: 'r1', runDir, reportsDir, env: 'unit', testResults });

    expect(report).toEqual({
      file: path.join(reportsDir, 'log-report-r1.html'),
      logs: 2,
      tests: 1
    });
    const html = fs.readFileSync(report.file, 'utf8');
    expect(html).toContain('Log report of the run r1');
    expect(html).toContain('&lt;b&gt;slow&lt;/b&gt;');
    expect(html).not.toContain('<b>slow</b>');
    expect(html).toContain('Suite ok');
    expect(html).toContain('Errors and warnings (1)');
  });
});
