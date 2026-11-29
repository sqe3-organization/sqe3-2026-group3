const { leftBoards } = require('../clean-test-boards');

describe('clean test boards', () => {
  const now = Date.parse('2026-11-29T15:00:00Z');

  test('only the AT boards with a time older than 60 minutes are left boards', () => {
    const boards = [
      { id: '1', name: 'AT - test board a1b2c3 2026-11-29 12:00' },
      { id: '2', name: 'AT - test board d4e5f6 2026-11-29 14:30' },
      { id: '3', name: 'My real board 2026-11-29 12:00' },
      { id: '4', name: 'AT - board without time' },
    ];
    expect(leftBoards(boards, now).map((b) => b.id)).toEqual(['1']);
  });
});
