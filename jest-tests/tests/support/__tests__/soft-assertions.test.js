// Soft assertions: every check runs and the test fails once with the list of the failed checks.
const { softly, SoftAssertionError } = require('../soft-assertions');

describe('softly', () => {
  test('passes when every check passes', async () => {
    await expect(
      softly((check) => {
        check('one', () => expect(1).toBe(1));
        check('two', () => expect('a').toBe('a'));
      })
    ).resolves.toBeUndefined();
  });

  test('runs all the checks and reports every failure with its label', async () => {
    const ran = [];
    const steps = (check) => {
      check('status', () => {
        ran.push('status');
        expect('Stuck').toBe('Done');
      });
      check('date', () => {
        ran.push('date');
        expect(1).toBe(1);
      });
      check('text', () => {
        ran.push('text');
        expect('').toBeTruthy();
      });
    };
    const error = await softly(steps).catch((e) => e);
    expect(ran).toEqual(['status', 'date', 'text']);
    expect(error).toBeInstanceOf(SoftAssertionError);
    expect(error.failures.map((f) => f.label)).toEqual(['status', 'text']);
    expect(error.message).toContain('2 soft assertion(s) failed');
    expect(error.message).toContain('[status]');
    expect(error.message).not.toContain('\u001b[');
  });

  test('waits for async steps', async () => {
    await expect(
      softly(async (check) => {
        await Promise.resolve();
        check('late', () => expect(true).toBe(false));
      })
    ).rejects.toThrow('1 soft assertion(s) failed');
  });
});
