const { itemsApi } = require('../../main/api/items-api');
const { uniqueName } = require('../../core/fake-data');
const { createContext } = require('../support/context');
const { useTestBoard, useTestItem, useDelay } = require('../support/hooks');
const {
  expectOk,
  expectGqlError,
  expectRejected,
  expectItem,
  expectItemCount
} = require('../support/items-assertions');
const { nameLimitRows, createWithName, renameTo } = require('../support/items-steps');
const { eachRow } = require('../support/data-driven');

const INVALID_TOKEN = 'invalid_token_123';
const ctx = createContext();

describe('Items - Negative', () => {
  useTestBoard(ctx);

  describe('create_item and items', () => {
    useDelay();

    test('TC-ITEMS-009: Create item without item_name returns an error', async () => {
      const before = await itemsApi.count(ctx.boards.id);
      const res = await itemsApi.createWithoutName(ctx.boards.id);
      expectGqlError(res, 'create_item', { message: 'item_name', statuses: [200, 400] });
      await expectItemCount(ctx.boards.id, before);
    });

    eachRow(nameLimitRows('create', 'Negative'), '$id: $title', createWithName(ctx));

    test('TC-ITEMS-011: Create item with a board_id that does not exist returns an error', async () => {
      const { res } = await itemsApi.create('1', 'Ghost item');
      expectGqlError(res, 'create_item', { code: 'InvalidBoardIdException' });
    });

    test('TC-ITEMS-012: Create item with a group_id that does not exist returns an error', async () => {
      const before = await itemsApi.count(ctx.boards.id);
      const { res } = await itemsApi.create(
        ctx.boards.id,
        uniqueName('item'),
        {},
        { groupId: 'fake_group_123' }
      );
      expectGqlError(res, 'create_item');
      await expectItemCount(ctx.boards.id, before);
    });

    test('TC-ITEMS-013: Create item with an invalid token is rejected', async () => {
      const before = await itemsApi.count(ctx.boards.id);
      const { res } = await itemsApi.create(
        ctx.boards.id,
        uniqueName('item'),
        {},
        { token: INVALID_TOKEN }
      );
      expectRejected(res, { code: 'NOT_AUTHENTICATED' });
      await expectItemCount(ctx.boards.id, before);
    });

    test('TC-ITEMS-014: Create item without the Authorization header is rejected', async () => {
      const before = await itemsApi.count(ctx.boards.id);
      const { res } = await itemsApi.create(ctx.boards.id, uniqueName('item'), {}, { token: null });
      expectRejected(res);
      await expectItemCount(ctx.boards.id, before);
    });

    test('TC-ITEMS-015: Query an item id that does not exist returns an empty list', async () => {
      const res = await itemsApi.read('1');
      expectOk(res);
      expect(res.data.data.items).toEqual([]);
    });
  });

  describe('change_simple_column_value with an item', () => {
    useTestItem(ctx);

    eachRow(nameLimitRows('rename', 'Negative'), '$id: $title', renameTo(ctx));

    test('TC-ITEMS-025: Rename item with an invalid token is rejected and the name does not change', async () => {
      const { item } = await itemsApi.details(ctx.items.id);
      const res = await itemsApi.rename(ctx.boards.id, ctx.items.id, 'AT - Should not be saved', {
        token: INVALID_TOKEN
      });
      expectRejected(res, { code: 'NOT_AUTHENTICATED' });
      await expectItem(ctx.items.id, { name: item.name });
    });
  });

  describe('ids that do not exist', () => {
    useDelay();

    test('TC-ITEMS-021: Rename an item_id that does not exist returns an error', async () => {
      const res = await itemsApi.rename(ctx.boards.id, '1', 'Ghost name');
      expectGqlError(res, 'change_simple_column_value', { code: 'InvalidItemIdException' });
    });

    test('TC-ITEMS-024: Delete an item_id that does not exist returns an error', async () => {
      const res = await itemsApi.delete('1');
      expectGqlError(res, 'delete_item');
    });
  });
});
