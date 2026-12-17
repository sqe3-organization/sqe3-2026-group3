// Records every API call of a run, for the API coverage report.
// One JSON line per call in reports/api-coverage/<runId>/<pid>.jsonl, so parallel workers never write the same file.
const fs = require('node:fs');
const path = require('node:path');
const { config } = require('../utils/env');

const runDir = (runId = process.env.RUN_ID) =>
  path.join(config.paths.reports, 'api-coverage', runId ?? 'no-run-id');

// test file and test name that made the call (empty outside Jest)
function currentTest() {
  const state = globalThis.expect?.getState?.() ?? {};
  const file = state.testPath
    ? path.relative(config.paths.root, state.testPath).split(path.sep).join('/')
    : '';
  return { file, test: state.currentTestName ?? '' };
}

// outcome of a GraphQL call: ok, the code of the GraphQL error or the HTTP status
function outcomeOf(status, body) {
  const error = body?.errors?.[0];
  if (error) return error.extensions?.code ?? (status === 200 ? 'GraphQLError' : `HTTP ${status}`);
  return status >= 200 && status < 300 ? 'ok' : `HTTP ${status}`;
}

function record(entry) {
  if (!process.env.RUN_ID) return; // only the runs of Jest are measured
  const dir = runDir();
  fs.mkdirSync(dir, { recursive: true });
  fs.appendFileSync(
    path.join(dir, `${process.pid}.jsonl`),
    `${JSON.stringify({ ...currentTest(), ...entry })}\n`
  );
}

function readRun(runId) {
  const dir = runDir(runId);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.jsonl'))
    .flatMap((f) =>
      fs
        .readFileSync(path.join(dir, f), 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line))
    );
}

module.exports = { record, readRun, outcomeOf, runDir };
