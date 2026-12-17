// API coverage: the calls of a run (core/api-coverage.js) and the report (core/reporting/api-coverage-report.js).
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { GraphqlSchema } = require('../graphql-schema');
const { computeCoverage, writeCoverageReport } = require('../reporting/api-coverage-report');

const SDL = `
  enum Kind { a b }
  type Item { id: ID! name: String! state: String }
  type Query { items(ids: [ID!], newest: Boolean): [Item] }
  type Mutation { change(board: ID!, kind: Kind): Item }
`;
const schema = new GraphqlSchema(SDL);
const scope = {
  operations: [
    { kind: 'mutation', name: 'change' },
    { kind: 'query', name: 'items' }
  ],
  outcomes: ['ok', 'error']
};
const call = (operation, kind, extra) => ({
  operation,
  kind,
  args: [],
  argValues: {},
  fields: [],
  outcome: 'ok',
  schemaErrors: 0,
  file: 'tests/x.test.js',
  ...extra
});

function loadRecorder(env = { RUN_ID: 'unit-cov' }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'api-coverage-'));
  let recorder;
  jest.isolateModules(() => {
    jest.doMock('../../utils/env', () => ({
      config: { paths: { root, reports: path.join(root, 'reports') } }
    }));
    recorder = require('../api-coverage');
  });
  const saved = process.env.RUN_ID;
  if (env.RUN_ID) process.env.RUN_ID = env.RUN_ID;
  else delete process.env.RUN_ID;
  return {
    recorder,
    root,
    restore: () => {
      process.env.RUN_ID = saved;
    }
  };
}

describe('API coverage recorder', () => {
  test('each call is a JSON line with the test that made it, and readRun reads them back', () => {
    const { recorder, restore } = loadRecorder();
    try {
      recorder.record({ operation: 'change', outcome: 'ok' });
      recorder.record({ operation: 'items', outcome: 'ok' });
      const entries = recorder.readRun('unit-cov');
      expect(entries).toHaveLength(2);
      expect(entries[0].operation).toBe('change');
      expect(entries[0].file).toMatch(/core\/__tests__\/api-coverage\.test\.js$/);
      expect(entries[0].test).toContain('JSON line');
      expect(recorder.readRun('other-run')).toEqual([]);
    } finally {
      restore();
    }
  });

  test('without RUN_ID (outside Jest runs) nothing is written', () => {
    const { recorder, root, restore } = loadRecorder({});
    try {
      recorder.record({ operation: 'change' });
      expect(fs.existsSync(path.join(root, 'reports'))).toBe(false);
      expect(recorder.runDir()).toContain('no-run-id');
    } finally {
      restore();
    }
  });

  test('outcome is ok, the GraphQL error code or the HTTP status', () => {
    const { recorder, restore } = loadRecorder();
    restore();
    expect(recorder.outcomeOf(200, { data: {} })).toBe('ok');
    expect(
      recorder.outcomeOf(200, {
        errors: [{ message: 'x', extensions: { code: 'ColumnValueException' } }]
      })
    ).toBe('ColumnValueException');
    expect(recorder.outcomeOf(200, { errors: [{ message: 'x' }] })).toBe('GraphQLError');
    expect(recorder.outcomeOf(401, { errors: [{ message: 'x' }] })).toBe('HTTP 401');
    expect(recorder.outcomeOf(500, '')).toBe('HTTP 500');
  });
});

describe('API coverage report', () => {
  test('without calls everything is missing', () => {
    const result = computeCoverage([], scope, schema);
    expect(result.criteria.map((c) => [c.key, c.covered, c.total])).toEqual([
      ['operations', 0, 2],
      ['parameters', 0, 4],
      ['values', 0, 4],
      ['outcomes', 0, 4],
      ['fields', 0, 6]
    ]);
    expect(result.percent).toBe(0);
  });

  test('each criterion counts what the calls used', () => {
    const entries = [
      call('change', 'mutation', {
        args: ['board', 'kind'],
        argValues: { kind: 'a' },
        fields: ['id', 'name']
      }),
      call('change', 'mutation', {
        args: ['board'],
        outcome: 'ColumnValueException',
        fields: ['state']
      }),
      call('items', 'query', {
        args: ['ids', 'newest'],
        argValues: { newest: true },
        fields: ['id'],
        outcome: 'HTTP 401',
        schemaErrors: 2
      }),
      call('me', 'query')
    ];
    const result = computeCoverage(entries, scope, schema);
    const byKey = Object.fromEntries(result.criteria.map((c) => [c.key, c]));
    expect(byKey.operations.percent).toBe(100);
    expect(byKey.parameters.covered).toBe(4);
    expect(byKey.values.missing).toEqual(['change(kind: b)', 'items(newest: false)']);
    expect(byKey.outcomes.missing).toEqual(['items -> ok']);
    // the fields of a call that failed do not count
    expect(byKey.fields.missing).toEqual([
      'change { state }',
      'items { id }',
      'items { name }',
      'items { state }'
    ]);
    expect(result.operations[0]).toMatchObject({
      calls: 2,
      errorCodes: ['ColumnValueException'],
      schemaErrors: 0
    });
    expect(result.operations[1]).toMatchObject({
      calls: 1,
      errorCodes: ['HTTP 401'],
      schemaErrors: 2
    });
    expect(result.covered).toBe(2 + 4 + 2 + 3 + 2);
    expect(result.files).toEqual(['tests/x.test.js']);
  });

  test('an operation that is not in the schema is an error of the model', () => {
    expect(() =>
      computeCoverage([], { operations: [{ kind: 'query', name: 'nope' }] }, schema)
    ).toThrow('not in the GraphQL schema');
  });

  test('the report is written as markdown and JSON for every scope', () => {
    const reportsDir = path.join(
      fs.mkdtempSync(path.join(os.tmpdir(), 'api-cov-report-')),
      'reports'
    );
    const entries = [call('change', 'mutation', { args: ['board'], fields: ['id'] })];
    const report = writeCoverageReport({
      entries,
      model: { feature: scope, empty: { operations: [] } },
      schema,
      reportsDir,
      runId: 'r1'
    });
    expect(report.file).toBe(path.join(reportsDir, 'api-coverage-r1.md'));
    expect(fs.readFileSync(report.file, 'utf8')).toContain('# API coverage - feature (run r1)');
    expect(report.markdown).toContain('| mutation change | 1 | - | 0 |');
    expect(report.markdown).toContain('**Parameters (arguments)**: change(kind)');
    expect(
      JSON.parse(fs.readFileSync(path.join(reportsDir, 'api-coverage-r1.json'), 'utf8')).empty
        .percent
    ).toBe(100);
  });
});
