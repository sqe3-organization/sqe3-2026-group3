const { itemsApi } = require('../../main/api/items-api');
const { columnValuesApi } = require('../../main/api/column-values-api');
const { uniqueName } = require('../../core/fake-data');
const { expectSchema } = require('../support/assertions');
const { createContext } = require('../support/context');
const { useTestBoard, useTestGroups, useTestItem, useDelay } = require('../support/hooks');
const {
  expectOk,
  expectCreated,
  expectItem,
  expectItemGone
} = require('../support/items-assertions');

const ctx = createContext();

describe('Items - Positive', () => {
  useTestBoard(ctx);
  useTestGroups(ctx);

  describe('create_item and items', () => {
    useDelay();

    test('TC-ITEMS-001: Create item with board_id and item_name returns the item id and the same name', async () => {
      const name = uniqueName('item');
      const { res } = await itemsApi.create(ctx.boards.id, name);
      expectCreated(res, name);
    });

    test('TC-ITEMS-003: Create item with group_id places it in that group', async () => {
      const { res, id } = await itemsApi.create(
        ctx.boards.id,
        uniqueName('item'),
        {},
        { groupId: ctx.groups.secondId }
      );
      expectCreated(res);
      await expectItem(id, { groupId: ctx.groups.secondId });
    });

    test('TC-ITEMS-004: Create item without group_id places it in the top group', async () => {
      const { res, id } = await itemsApi.create(ctx.boards.id, uniqueName('item'));
      expectCreated(res);
      await expectItem(id, { groupId: ctx.groups.topId });
    });

    test('TC-ITEMS-005: Column values sent on creation are saved and returned', async () => {
      const values = { status: 'Working on it', text: 'Initial text' };
      const body = columnValuesApi.build(values);
      const { res, id } = await itemsApi.create(ctx.boards.id, uniqueName('item'), body, {
        groupId: ctx.groups.secondId
      });
      expectCreated(res);
      await expectItem(id, values);
    });

    test('TC-ITEMS-002: Query the created item returns its name, board and group', async () => {
      const name = uniqueName('item');
      const { id } = await itemsApi.create(
        ctx.boards.id,
        name,
        {},
        { groupId: ctx.groups.secondId }
      );
      const { res, item } = await itemsApi.details(id);
      expectOk(res);
      expect(res.data.data.items).toHaveLength(1);
      expectSchema('itemDetails', item);
      expect(item.group.title.length).toBeGreaterThan(0);
      expect({
        name: item.name,
        boardId: item.board.id,
        groupId: item.group.id,
        state: item.state
      }).toEqual({
        name,
        boardId: ctx.boards.id,
        groupId: ctx.groups.secondId,
        state: 'active'
      });
    });
  });

  describe('change_simple_column_value, delete_item and archive_item', () => {
    useTestItem(ctx);

    test('TC-ITEMS-017: Rename item with change_simple_column_value returns the new name', async () => {
      const res = await itemsApi.rename(ctx.boards.id, ctx.items.id, 'AT - Renamed item');
      expectOk(res);
      expect(res.data.data.change_simple_column_value).toEqual({
        id: ctx.items.id,
        name: 'AT - Renamed item'
      });
      await expectItem(ctx.items.id, { name: 'AT - Renamed item' });
    });

    test('TC-ITEMS-022: Delete an existing item returns its id', async () => {
      const { id } = ctx.items;
      const res = await itemsApi.delete(id);
      if (res.data?.data?.delete_item) ctx.items = {};
      expectOk(res);
      expect(res.data.data.delete_item.id).toBe(id);
    });

    test('TC-ITEMS-023: Query a deleted item does not return an active item', async () => {
      const { id } = ctx.items;
      const res = await itemsApi.delete(id);
      if (res.data?.data?.delete_item) ctx.items = {};
      expectOk(res);
      await expectItemGone(id);
    });

    test('TC-ITEMS-026: Archive an item returns its id and the item state is archived', async () => {
      const res = await itemsApi.archive(ctx.items.id);
      expectOk(res);
      expect(res.data.data.archive_item.id).toBe(ctx.items.id);
      await expectItem(ctx.items.id, { state: 'archived' });
    });
  });
});
