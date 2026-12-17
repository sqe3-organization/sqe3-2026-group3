const fs = require('fs');
const path = require('path');

class JsonReporter {
  onRunComplete(_contexts, results) {
    const outputDirectory = path.resolve(__dirname, '../reports');
    fs.mkdirSync(outputDirectory, { recursive: true });

    const report = {
      generatedAt: new Date().toISOString(),
      summary: {
        total: results.numTotalTests,
        passed: results.numPassedTests,
        failed: results.numFailedTests,
        skipped: results.numPendingTests,
        successRate:
          results.numTotalTests === 0
            ? 0
            : Number(((results.numPassedTests / results.numTotalTests) * 100).toFixed(2)),
        durationMs: results.testResults.reduce(
          (total, suite) => total + suite.perfStats.end - suite.perfStats.start,
          0
        )
      },
      suites: results.testResults.map((suite) => ({
        file: path.relative(process.cwd(), suite.testFilePath),
        durationMs: suite.perfStats.end - suite.perfStats.start,
        tests: suite.testResults.map((test) => ({
          name: test.fullName,
          status: ['pending', 'todo', 'disabled'].includes(test.status) ? 'skipped' : test.status,
          durationMs: test.duration,
          failureMessages: test.failureMessages
        }))
      }))
    };

    fs.writeFileSync(
      path.join(outputDirectory, 'jest-results.json'),
      `${JSON.stringify(report, null, 2)}\n`,
      'utf8'
    );
  }
}

module.exports = JsonReporter;
