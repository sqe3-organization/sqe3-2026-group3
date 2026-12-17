// Soft assertions: several checks that do not stop at the first failure.
// Jest has only hard assertions (expect throws), so this helper runs every check, keeps the errors
// and fails the test once at the end with the list of all the checks that failed.
//
//   await softly(async (check) => {
//     check('status', () => expect(values.status).toBe('Done'));
//     check('date', () => expect(values.date).toBe('2026-11-15'));
//   });
//
// Use it for checks that do not depend on each other (fields of one response).
// Do not use it for preconditions or ids that the next steps need: there a hard assertion must stop the test.
const { stripVTControlCharacters } = require('node:util');
const { logger } = require('../../core/logger');

class SoftAssertionError extends Error {
  constructor(failures) {
    super(
      `${failures.length} soft assertion(s) failed:\n${failures.map((f, i) => `  ${i + 1}) [${f.label}] ${f.message}`).join('\n')}`
    );
    this.name = 'SoftAssertionError';
    this.failures = failures;
  }
}

async function softly(steps) {
  const failures = [];
  let checks = 0;
  const check = (label, assertion) => {
    checks += 1;
    try {
      assertion();
    } catch (error) {
      // the message of expect has colors for the terminal, the log keeps plain text
      const message = stripVTControlCharacters(error.message)
        .split('\n')
        .filter(Boolean)
        .join(' | ');
      logger.warn(`[soft] ${label} failed: ${message}`);
      failures.push({ label, message });
    }
  };
  await steps(check);
  logger.info(`[soft] ${checks - failures.length} of ${checks} checks passed`);
  if (failures.length) throw new SoftAssertionError(failures);
}

module.exports = { softly, SoftAssertionError };
