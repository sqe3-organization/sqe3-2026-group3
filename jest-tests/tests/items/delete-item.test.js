const { itemsApi } = require('../../main/api/items-api');
const { createContext } = require('../support/context');
const { useTestBoard, useTestItem, useDelay } = require('../support/hooks');
const { expectOk, expectGqlError, expectItem, expectItemGone } = require('../support/items-assertions');

const ctx = createContext();

describe('Items - delete_item and archive_item', () => {
  useTestBoard(ctx);

  describe('with an item', () => {
    useTestItem(ctx);

    test('TC-ITEMS-022: Delete an existing item returns its id', async () => {
      const res = await itemsApi.delete(ctx.items.id);
      expectOk(res);
      expect(res.data.data.delete_item.id).toBe(ctx.items.id);
    });

    test('TC-ITEMS-023: Query a deleted item does not return an active item', async () => {
      expectOk(await itemsApi.delete(ctx.items.id));
      await expectItemGone(ctx.items.id);
    });

    test('TC-ITEMS-026: Archive an item returns its id and the item state is archived', async () => {
      const res = await itemsApi.archive(ctx.items.id);
      expectOk(res);
      expect(res.data.data.archive_item.id).toBe(ctx.items.id);
      await expectItem(ctx.items.id, { state: 'archived' });
    });
  });

  describe('without an item', () => {
    useDelay();

    test('TC-ITEMS-024: Delete an item_id that does not exist returns an error', async () => {
      const res = await itemsApi.delete('1');
      expectGqlError(res, 'delete_item');
    });
  });
});
