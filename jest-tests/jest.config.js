const { createRunId } = require('./utils/run-id');

// One id per run. The logs of the run go to logs/<RUN_ID>/ and the reports use the same id.
process.env.RUN_ID ??= createRunId();
const runId = process.env.RUN_ID;

// The tests are split by when they run (see docs/FRAMEWORK.md, "Test organization"):
//   unit       -> core and utils, no token, seconds. Every pull request.
//   smoke      -> critical path against monday.com, about 1 minute. Every push to main.
//   regression -> all the tests of each feature (folder = area, file = type). Manual run.
// the environment is node plus fail fast, which is only on with jest.fail-fast.config.js or FAIL_FAST=true
const project = (displayName, testMatch, extra = {}) => ({
  displayName,
  testMatch,
  testEnvironment: '<rootDir>/tests/support/fail-fast-environment.js',
  ...extra
});

module.exports = {
  projects: [
    project(
      'unit',
      [
        '<rootDir>/core/**/__tests__/*.test.js',
        '<rootDir>/utils/__tests__/*.test.js',
        '<rootDir>/main/__tests__/*.test.js',
        '<rootDir>/scripts/__tests__/*.test.js',
        '<rootDir>/tests/support/__tests__/*.test.js',
        '<rootDir>/tests/setup.test.js'
      ],
      {
        setupFiles: ['<rootDir>/tests/support/unit-env.js']
      }
    ),
    project('smoke', ['<rootDir>/tests/smoke/**/*.test.js']),
    project('regression', [
      '<rootDir>/tests/column-values/**/*.test.js',
      '<rootDir>/tests/items/**/*.test.js'
    ])
  ],
  collectCoverageFrom: ['core/**/*.js', 'utils/**/*.js', 'main/**/*.js', '!**/__tests__/**'],
  coverageReporters: ['text', 'text-summary', 'html', 'json-summary'],
  coverageDirectory: 'reports/coverage',
  // the core and the utils must stay stable (unit project, npm run test:coverage)
  coverageThreshold: {
    './core/': { statements: 90, branches: 80, functions: 90, lines: 90 },
    './utils/': { statements: 90, branches: 80, functions: 90, lines: 90 }
  },
  // monday.com has a rate limit, so the test files run one after the other
  maxWorkers: 1,
  // global on purpose: Jest does not read testTimeout inside a project (the default would be 5 s)
  testTimeout: 60000,
  verbose: true,
  reporters: [
    'default',
    [
      'jest-html-reporters',
      {
        publicPath: './reports',
        filename: `test-report-${runId}.html`,
        pageTitle: 'monday.com API tests - Group 3',
        expand: false,
        includeFailureMsg: true,
        inlineSource: true
      }
    ],
    [
      'jest-junit',
      { outputDirectory: './reports', outputName: `junit-${runId}.xml`, addFileAttribute: 'true' }
    ],
    '<rootDir>/core/reporting/summary-reporter.js',
    '<rootDir>/core/reporting/log-reporter.js',
    '<rootDir>/core/reporting/api-coverage-reporter.js'
  ]
};
