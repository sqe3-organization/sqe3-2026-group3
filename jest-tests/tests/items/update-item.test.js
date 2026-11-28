const path = require('node:path');
const { itemsApi } = require('../../main/api/items-api');
const { loadDataset } = require('../../utils/data-loader');
const { createContext } = require('../support/context');
const { useTestBoard, useTestItem, useDelay } = require('../support/hooks');
const { expectOk, expectGqlError, expectRejected, expectItem } = require('../support/items-assertions');
const { eachRow } = require('../support/data-driven');

const DATA = path.join(__dirname, '..', 'data', 'items');
const INVALID_TOKEN = 'invalid_token_123';
const ctx = createContext();

const limitRows = loadDataset(path.join(DATA, 'name-limits.json'))
  .filter((row) => row.action === 'rename')
  .map((row) => ({ ...row, value: row.char.repeat(row.length) }));

async function currentName() {
  const { item } = await itemsApi.details(ctx.items.id);
  return item.name;
}

async function nameLimit({ value, valid }) {
  const before = await currentName();
  const res = await itemsApi.rename(ctx.boards.id, ctx.items.id, value);
  if (valid) {
    expectOk(res);
    await expectItem(ctx.items.id, { name: value });
  } else {
    expectGqlError(res, 'change_simple_column_value');
    await expectItem(ctx.items.id, { name: before });
  }
}

describe('Items - rename with change_simple_column_value', () => {
  useTestBoard(ctx);

  describe('with an item', () => {
    useTestItem(ctx);

    test('TC-ITEMS-017: Rename item with change_simple_column_value returns the new name', async () => {
      const res = await itemsApi.rename(ctx.boards.id, ctx.items.id, 'AT - Renamed item');
      expectOk(res);
      expect(res.data.data.change_simple_column_value).toEqual({ id: ctx.items.id, name: 'AT - Renamed item' });
      await expectItem(ctx.items.id, { name: 'AT - Renamed item' });
    });

    describe('name limits (dataset)', () => {
      eachRow(limitRows, '$id: $title', nameLimit);
    });

    test('TC-ITEMS-025: Rename item with an invalid token is rejected and the name does not change', async () => {
      const before = await currentName();
      const res = await itemsApi.rename(ctx.boards.id, ctx.items.id, 'AT - Should not be saved', { token: INVALID_TOKEN });
      expectRejected(res, { code: 'NOT_AUTHENTICATED' });
      await expectItem(ctx.items.id, { name: before });
    });
  });

  describe('without an item', () => {
    useDelay();

    test('TC-ITEMS-021: Rename an item_id that does not exist returns an error', async () => {
      const res = await itemsApi.rename(ctx.boards.id, '1', 'Ghost name');
      expectGqlError(res, 'change_simple_column_value', { code: 'InvalidItemIdException' });
    });
  });
});
