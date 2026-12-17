// Builds the log report again from the files in logs/, without running the tests.
// usage: npm run report:logs            -> last run
//        npm run report:logs -- <runId> -> one run
const fs = require('node:fs');
const path = require('node:path');
const { buildLogReport } = require('./log-report');
const { config } = require('../../utils/env');

// returns the report, or null when there are no logs yet
function rebuild(runId = latestRun()) {
  if (!runId) return null;
  return buildLogReport({
    runId,
    runDir: path.join(config.paths.logs, runId),
    reportsDir: config.paths.reports,
    env: config.env
  });
}

function latestRun() {
  return fs.existsSync(config.paths.logs)
    ? fs.readdirSync(config.paths.logs).sort().at(-1)
    : undefined;
}

if (require.main === module) {
  const report = rebuild(process.argv[2]);
  if (!report) {
    process.stderr.write('There are no logs yet. Run the tests first.\n');
    process.exit(1);
  }
  process.stdout.write(`Log report: ${report.file} (${report.logs} log lines)\n`);
}

module.exports = { rebuild, latestRun };
