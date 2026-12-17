// API coverage of a run, with the criteria of "Test Coverage Criteria for RESTful Web APIs"
// (Martin-Lopez, Segura, Ruiz-Cortes, 2019) adapted to GraphQL, where every query or mutation is an "endpoint":
//   input:  operations, parameters (arguments) and parameter values (true/false and enum values)
//   output: outcomes (ok and error of each operation) and response fields of the returned type
// The universe of each criterion comes from the GraphQL schema, so nobody has to count it by hand.
const fs = require('node:fs');
const path = require('node:path');

const CRITERIA = [
  ['operations', 'Operations'],
  ['parameters', 'Parameters (arguments)'],
  ['values', 'Parameter values (Boolean / enum)'],
  ['outcomes', 'Outcomes (ok / error)'],
  ['fields', 'Response fields']
];

const pct = (covered, total) => (total ? Math.round((covered / total) * 1000) / 10 : 100);
const isError = (outcome) => outcome !== 'ok';

// schema: object with operationInfo(kind, name) (core/graphql-schema.js)
function computeCoverage(entries, scope, schema) {
  const items = Object.fromEntries(CRITERIA.map(([key]) => [key, []]));
  const add = (criterion, element, covered) => items[criterion].push({ element, covered });
  const operations = [];

  for (const { kind, name } of scope.operations) {
    const info = schema.operationInfo(kind, name);
    if (!info) throw new Error(`The ${kind} ${name} is not in the GraphQL schema`);
    const calls = entries.filter((e) => e.kind === kind && e.operation === name);
    const okCalls = calls.filter((e) => e.outcome === 'ok');
    add('operations', name, calls.length > 0);

    for (const arg of info.args) {
      add(
        'parameters',
        `${name}(${arg.name})`,
        calls.some((c) => c.args.includes(arg.name))
      );
      for (const value of arg.values ?? []) {
        add(
          'values',
          `${name}(${arg.name}: ${value})`,
          calls.some((c) => c.argValues?.[arg.name] === value)
        );
      }
    }
    for (const outcome of scope.outcomes ?? ['ok', 'error']) {
      const seen = outcome === 'error' ? calls.some((c) => isError(c.outcome)) : okCalls.length > 0;
      add('outcomes', `${name} -> ${outcome}`, seen);
    }
    for (const field of info.fields) {
      add(
        'fields',
        `${name} { ${field} }`,
        okCalls.some((c) => c.fields.includes(field))
      );
    }
    operations.push({
      kind,
      name,
      calls: calls.length,
      errorCodes: [...new Set(calls.filter((c) => isError(c.outcome)).map((c) => c.outcome))],
      schemaErrors: calls.reduce((sum, c) => sum + (c.schemaErrors ?? 0), 0)
    });
  }

  const criteria = CRITERIA.map(([key, label]) => {
    const covered = items[key].filter((i) => i.covered).length;
    const missing = items[key].filter((i) => !i.covered).map((i) => i.element);
    return {
      key,
      label,
      covered,
      total: items[key].length,
      percent: pct(covered, items[key].length),
      missing
    };
  });
  const covered = criteria.reduce((sum, c) => sum + c.covered, 0);
  const total = criteria.reduce((sum, c) => sum + c.total, 0);
  const average =
    Math.round((criteria.reduce((sum, c) => sum + c.percent, 0) / criteria.length) * 10) / 10;
  const files = [
    ...new Set(
      entries
        .filter((e) => scope.operations.some((o) => o.name === e.operation))
        .map((e) => e.file || '-')
    )
  ].sort();
  return {
    criteria,
    operations,
    covered,
    total,
    percent: pct(covered, total),
    average,
    files,
    requests: entries.length
  };
}

function toMarkdown(name, result, { runId } = {}) {
  const lines = [
    `# API coverage - ${name}${runId ? ` (run ${runId})` : ''}`,
    '',
    `**Total: ${result.percent}%** (${result.covered} of ${result.total} elements) - average of the criteria ${result.average}%`,
    '',
    '| Criterion | Covered | Total | % |',
    '|---|---|---|---|',
    ...result.criteria.map((c) => `| ${c.label} | ${c.covered} | ${c.total} | ${c.percent}% |`),
    '',
    '| Operation | Calls | Error codes seen | Schema errors |',
    '|---|---|---|---|',
    ...result.operations.map(
      (o) =>
        `| ${o.kind} ${o.name} | ${o.calls} | ${o.errorCodes.join(', ') || '-'} | ${o.schemaErrors} |`
    ),
    '',
    `Test files that called these operations: ${result.files.join(', ') || '-'}`,
    '',
    '## Not covered',
    ...result.criteria
      .filter((c) => c.missing.length)
      .flatMap((c) => ['', `**${c.label}**: ${c.missing.join(', ')}`]),
    ''
  ];
  return lines.join('\n');
}

// writes api-coverage-<runId>.md and .json for every scope of the model
function writeCoverageReport({ entries, model, schema, reportsDir, runId }) {
  fs.mkdirSync(reportsDir, { recursive: true });
  const results = {};
  const markdown = [];
  for (const [name, scope] of Object.entries(model)) {
    results[name] = computeCoverage(entries, scope, schema);
    markdown.push(toMarkdown(name, results[name], { runId }));
  }
  const base = path.join(reportsDir, `api-coverage-${runId}`);
  fs.writeFileSync(`${base}.json`, JSON.stringify(results, null, 2));
  fs.writeFileSync(`${base}.md`, markdown.join('\n'));
  return { file: `${base}.md`, results, markdown: markdown.join('\n') };
}

module.exports = { computeCoverage, toMarkdown, writeCoverageReport, CRITERIA };
