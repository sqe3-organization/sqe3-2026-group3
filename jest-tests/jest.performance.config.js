// Performance tests (Lab 7): only tests/performance, one file at a time. Not part of npm test,
// because they send many requests to monday.com. Run them with npm run test:performance.
const base = require('./jest.config');

module.exports = {
  ...base,
  projects: [
    {
      displayName: 'performance',
      testMatch: ['<rootDir>/tests/performance/**/*.test.js'],
      testEnvironment: '<rootDir>/tests/support/fail-fast-environment.js'
    }
  ],
  testTimeout: 300000
};
