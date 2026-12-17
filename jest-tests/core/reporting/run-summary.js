// Summary of one run by area (feature) and owner, and the history of the runs.
// It only works with the results that Jest gives, so it can be tested without monday.com.
const fs = require('node:fs');
const path = require('node:path');
const { stripVTControlCharacters } = require('node:util');

// what Jest says when a test.failing does not fail
const BUG_FIXED_MESSAGE = 'Failing test passed even though it was supposed to fail';
const HISTORY_HEADER =
  'runId,env,projects,tests,passed,failed,skipped,knownBugs,passRate,durationSec';

// tests/items/create-item.test.js -> items, core/__tests__/logger.test.js -> core, tests/setup.test.js -> setup
function areaOf(testPath, root) {
  const parts = path.relative(root, testPath).split(path.sep);
  if (parts[0] !== 'tests') return parts[0];
  return parts.length > 2 ? parts[1] : path.basename(parts[1], '.test.js');
}

// [BUG-01], [BUG-ITEMS-02] in the title of a test.failing
const bugIdOf = (title) => title.match(/\[(BUG-[\w-]+)\]/)?.[1] ?? 'no id';

function buildSummary(results, { root, features = {}, env = 'default', runId = '' }) {
  const areas = new Map();
  const failures = [];
  const knownBugs = [];

  for (const file of results.testResults) {
    const key = areaOf(file.testFilePath, root);
    const info = features[key] ?? { feature: key, owner: '-' };
    if (!areas.has(key)) {
      areas.set(key, {
        key,
        ...info,
        project: file.displayName?.name ?? file.displayName ?? '-',
        tests: 0,
        passed: 0,
        failed: 0,
        skipped: 0,
        knownBugs: 0,
        durationMs: 0
      });
    }
    const area = areas.get(key);
    area.durationMs += (file.perfStats?.end ?? 0) - (file.perfStats?.start ?? 0);

    if (file.testExecError) {
      // the file did not run: it counts as one failed test, so the pass rate goes down
      area.tests += 1;
      area.failed += 1;
      failures.push({
        area: key,
        name: path.basename(file.testFilePath),
        message: file.testExecError.message
      });
    }
    for (const test of file.testResults) {
      area.tests += 1;
      if (test.status === 'passed') area.passed += 1;
      else if (test.status === 'failed') area.failed += 1;
      else area.skipped += 1;

      if (test.failing && test.status === 'passed') {
        area.knownBugs += 1;
        knownBugs.push({ area: key, bug: bugIdOf(test.title), name: test.fullName });
      }
      if (test.status === 'failed') {
        // a test.failing whose steps passed means the bug is not there anymore;
        // if it failed for another reason (for example the setup), the real error is shown
        const bugFixed =
          test.failing && test.failureMessages.some((m) => m.includes(BUG_FIXED_MESSAGE));
        const message = bugFixed
          ? 'test.failing passed: check if the bug was fixed'
          : firstLine(test.failureMessages[0]);
        failures.push({ area: key, name: test.fullName, message });
      }
    }
  }

  const list = [...areas.values()];
  const total = list.reduce(
    (sum, a) => ({
      tests: sum.tests + a.tests,
      passed: sum.passed + a.passed,
      failed: sum.failed + a.failed,
      skipped: sum.skipped + a.skipped,
      knownBugs: sum.knownBugs + a.knownBugs
    }),
    { tests: 0, passed: 0, failed: 0, skipped: 0, knownBugs: 0 }
  );
  const executed = total.tests - total.skipped;
  const durationSec = Math.round((Date.now() - results.startTime) / 1000);

  return {
    runId,
    env,
    projects: [...new Set(list.map((a) => a.project))].join('+'),
    status: total.failed === 0 && results.numRuntimeErrorTestSuites === 0 ? 'passed' : 'failed',
    areas: list,
    total: {
      ...total,
      passRate: executed ? Math.round((total.passed / executed) * 1000) / 10 : 0,
      durationSec
    },
    failures,
    knownBugs
  };
}

function firstLine(message = '') {
  // without the colors of the terminal
  const clean = stripVTControlCharacters(message);
  return (
    clean
      .split('\n')
      .find((line) => line.trim())
      ?.trim()
      .slice(0, 200) ?? ''
  );
}

const seconds = (ms) => `${Math.round(ms / 1000)} s`;

function toMarkdown(summary, history = []) {
  const { total } = summary;
  const lines = [
    `## API tests - run ${summary.runId}`,
    '',
    `**${summary.status === 'passed' ? 'PASSED' : 'FAILED'}** | env ${summary.env} | ${summary.projects} | ` +
      `${total.tests} tests, ${total.passed} passed, ${total.failed} failed, ${total.skipped} skipped | ` +
      `pass rate ${total.passRate}% | known bugs ${total.knownBugs} | ${total.durationSec} s`,
    '',
    '| Area | Owner | Project | Tests | Passed | Failed | Skipped | Known bugs | Time |',
    '|---|---|---|---|---|---|---|---|---|',
    ...summary.areas.map(
      (a) =>
        `| ${a.feature} | ${a.owner} | ${a.project} | ${a.tests} | ${a.passed} | ${a.failed} | ${a.skipped} | ${a.knownBugs} | ${seconds(a.durationMs)} |`
    )
  ];
  if (summary.failures.length) {
    lines.push(
      '',
      '### Failed',
      '',
      ...summary.failures.map((f) => `- **${f.area}** ${f.name}: ${f.message}`)
    );
  }
  if (summary.knownBugs.length) {
    const byBug = Map.groupBy(summary.knownBugs, (b) => `${b.area} ${b.bug}`);
    lines.push(
      '',
      '### Known bugs still present',
      '',
      ...[...byBug].map(([key, tests]) => `- ${key}: ${tests.length} test(s)`)
    );
  }
  if (history.length) {
    lines.push(
      '',
      '### Last runs',
      '',
      '| Run | Env | Projects | Tests | Failed | Known bugs | Pass rate | Time |',
      '|---|---|---|---|---|---|---|---|',
      ...history
        .slice(-10)
        .map(
          (h) =>
            `| ${h.runId} | ${h.env} | ${h.projects} | ${h.tests} | ${h.failed} | ${h.knownBugs} | ${h.passRate}% | ${h.durationSec} s |`
        )
    );
  }
  return `${lines.join('\n')}\n`;
}

function readHistory(file) {
  if (!fs.existsSync(file)) return [];
  const [header, ...rows] = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean);
  const keys = header.split(',');
  return rows.map((row) => Object.fromEntries(row.split(',').map((value, i) => [keys[i], value])));
}

function appendHistory(file, summary) {
  const { total } = summary;
  const row = [
    summary.runId,
    summary.env,
    summary.projects,
    total.tests,
    total.passed,
    total.failed,
    total.skipped,
    total.knownBugs,
    total.passRate,
    total.durationSec
  ].join(',');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) fs.writeFileSync(file, `${HISTORY_HEADER}\n`);
  fs.appendFileSync(file, `${row}\n`);
  return readHistory(file);
}

module.exports = {
  areaOf,
  bugIdOf,
  buildSummary,
  toMarkdown,
  readHistory,
  appendHistory,
  HISTORY_HEADER
};
