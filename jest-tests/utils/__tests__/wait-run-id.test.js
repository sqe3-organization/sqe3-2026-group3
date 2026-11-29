const { wait } = require('../wait');
const { createRunId } = require('../run-id');

describe('wait', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('resolves only after the given time', async () => {
    const done = jest.fn();
    const promise = wait(4000).then(done);

    await jest.advanceTimersByTimeAsync(3999);
    expect(done).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    await promise;
    expect(done).toHaveBeenCalledTimes(1);
  });
});

describe('createRunId', () => {
  test('uses the local date and time without spaces or colons', () => {
    expect(createRunId(new Date(2026, 10, 29, 9, 5, 3))).toBe('2026-11-29-09-05-03');
  });

  test('without a date it uses now', () => {
    expect(createRunId()).toMatch(/^\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}$/);
  });
});
