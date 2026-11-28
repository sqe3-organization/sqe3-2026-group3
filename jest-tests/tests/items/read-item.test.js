const { itemsApi } = require('../../main/api/items-api');
const { uniqueName } = require('../../core/fake-data');
const { expectSchema } = require('../support/assertions');
const { createContext } = require('../support/context');
const { useTestBoard, useTestGroups, useDelay } = require('../support/hooks');
const { expectOk } = require('../support/items-assertions');

const ctx = createContext();

describe('Items - items query', () => {
  useTestBoard(ctx);
  useTestGroups(ctx);
  useDelay();

  test('TC-ITEMS-002: Query the created item returns its name, board and group', async () => {
    const name = uniqueName('item');
    const { id } = await itemsApi.create(ctx.boards.id, name, {}, { groupId: ctx.groups.secondId });
    const { res, item } = await itemsApi.details(id);
    expectOk(res);
    expect(res.data.data.items).toHaveLength(1);
    expectSchema('itemDetails', item);
    expect(item.group.title.length).toBeGreaterThan(0);
    expect({ name: item.name, boardId: item.board.id, groupId: item.group.id, state: item.state }).toEqual({
      name,
      boardId: ctx.boards.id,
      groupId: ctx.groups.secondId,
      state: 'active',
    });
  });

  test('TC-ITEMS-015: Query an item id that does not exist returns an empty list', async () => {
    const res = await itemsApi.read('1');
    expectOk(res);
    expect(res.data.data.items).toEqual([]);
  });
});
