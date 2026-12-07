// Fail fast (Lab 6): the run stops at the first failed test.
//   bail: 1        -> Jest does not start another test file after a file with a failure
//   failFast: true -> tests/support/fail-fast-environment.js skips the rest of the tests of that file
// Used for smoke / build verification: if the critical path is broken, the other results do not matter.
const base = require('./jest.config');

module.exports = {
  ...base,
  bail: 1,
  projects: base.projects.map((project) => ({
    ...project,
    testEnvironmentOptions: { ...project.testEnvironmentOptions, failFast: true },
  })),
};
