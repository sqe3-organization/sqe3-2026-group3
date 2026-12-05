// Fail fast: after the first failed test, the rest of the tests of the file are skipped.
// Jest only has --bail, which stops after the first failed test FILE (the other tests of that file still run).
// This environment covers the part that Jest does not have. Together with --bail=1 the run stops at the first failure.
// It is on when the project has testEnvironmentOptions.failFast or the variable FAIL_FAST=true (npm run test:smoke:fail-fast).
const { TestEnvironment } = require('jest-environment-node');

class FailFastEnvironment extends TestEnvironment {
  constructor(config, context) {
    super(config, context);
    this.enabled = config.projectConfig.testEnvironmentOptions?.failFast === true || process.env.FAIL_FAST === 'true';
    this.failedTest = null;
  }

  async handleTestEvent(event) {
    if (!this.enabled) return;
    // test.failing (known bugs) passes when its code fails, so only real failures stop the run
    if (event.name === 'test_done' && event.test.errors.length && !event.test.failing) {
      this.failedTest ??= event.test.name;
    }
    if (event.name === 'hook_failure') this.failedTest ??= `${event.hook.type} hook`;
    if (!this.failedTest) return;
    // the next describe blocks are skipped too, so their beforeAll (create a board...) does not run
    if (event.name === 'run_describe_start') event.describeBlock.mode = 'skip';
    if (event.name === 'test_start') event.test.mode = 'skip';
  }
}

module.exports = FailFastEnvironment;
