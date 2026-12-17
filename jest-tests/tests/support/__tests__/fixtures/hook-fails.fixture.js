// Used by fail-fast-environment.test.js: the beforeAll fails like with an expired token.
describe('board setup fails', () => {
  beforeAll(() => {
    throw new Error('Not Authenticated');
  });
  test('first test of the block', () => {});
  test('second test of the block', () => {});
});

describe('next block', () => {
  test('is skipped', () => {});
});
