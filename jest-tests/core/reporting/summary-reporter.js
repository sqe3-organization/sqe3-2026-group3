// Jest reporter: summary of the run by area and owner, plus the history of the runs.
// Writes reports/summary-<runId>.md and reports/history.csv. In GitHub Actions it also fills the job summary.
const fs = require('node:fs');
const path = require('node:path');
const { buildSummary, toMarkdown, appendHistory } = require('./run-summary');
const { config } = require('../../utils/env');
const features = require('../../tests/features.json');

class SummaryReporter {
  onRunComplete(_contexts, results) {
    const runId = process.env.RUN_ID;
    const summary = buildSummary(results, {
      root: config.paths.root,
      features,
      env: config.env,
      runId
    });
    const history = appendHistory(path.join(config.paths.reports, 'history.csv'), summary);
    const markdown = toMarkdown(summary, history);

    const file = path.join(config.paths.reports, `summary-${runId}.md`);
    fs.writeFileSync(file, markdown);
    if (process.env.GITHUB_STEP_SUMMARY)
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
    process.stdout.write(
      `\nRun summary: ${file} (${summary.status}, pass rate ${summary.total.passRate}%)\n`
    );
  }
}

module.exports = SummaryReporter;
