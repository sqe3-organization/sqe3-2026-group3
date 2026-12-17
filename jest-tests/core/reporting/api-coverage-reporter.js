// Jest reporter: when the run ends it builds the API coverage report from the calls of the run.
// Runs without calls to the API (the unit project) do not write a report.
const fs = require('node:fs');
const { readRun } = require('../api-coverage');
const { writeCoverageReport } = require('./api-coverage-report');
const { config } = require('../../utils/env');
const { mondaySchema } = require('../../main/api/api-schema');
const model = require('../../tests/api-coverage-model.json');

class ApiCoverageReporter {
  onRunComplete() {
    const runId = process.env.RUN_ID;
    const entries = readRun(runId);
    if (!entries.length) return;
    const report = writeCoverageReport({
      entries,
      model,
      schema: mondaySchema(),
      reportsDir: config.paths.reports,
      runId
    });
    if (process.env.GITHUB_STEP_SUMMARY)
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report.markdown);
    const totals = Object.entries(report.results)
      .map(([name, r]) => `${name} ${r.percent}%`)
      .join(', ');
    process.stdout.write(`\nAPI coverage: ${report.file} (${totals})\n`);
  }
}

module.exports = ApiCoverageReporter;
