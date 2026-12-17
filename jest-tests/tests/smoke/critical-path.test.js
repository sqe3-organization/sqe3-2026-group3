// Smoke: the critical path of the API in a few requests (token, item, column values).
// If this suite fails there is no reason to run the regression. It runs on every push to main.
const { usersApi } = require('../../main/api/users-api');
const { itemsApi } = require('../../main/api/items-api');
const { columnValuesApi } = require('../../main/api/column-values-api');
const { createContext } = require('../support/context');
const { useTestBoard, useDelay } = require('../support/hooks');
const { expectCommon, expectSchema, expectChanged, expectItem } = require('../support/assertions');

const ctx = createContext();
const VALUES = { status: 'Done', date: '2026-11-15', text: 'Smoke text' };

describe('Smoke - critical path of monday.com', () => {
  useTestBoard(ctx);
  useDelay();

  test('SMOKE-01: The API token is accepted', async () => {
    const res = await usersApi.me();
    expectCommon(res);
    expect(res.status).toBe(200);
    expect(res.data.errors).toBeUndefined();
    expectSchema('me', res.data);
  });

  test('SMOKE-02: Create an item on the test board', async () => {
    const { res, id } = await itemsApi.create(ctx.boards.id, 'AT - smoke item');
    ctx.items = { id };
    expectCommon(res);
    expect(res.data.errors).toBeUndefined();
    expectSchema('createItemOk', res.data);
  });

  test('SMOKE-03: Update status, date and text of the item', async () => {
    const res = await columnValuesApi.change(
      ctx.boards.id,
      ctx.items.id,
      columnValuesApi.build(VALUES)
    );
    expectChanged(res, ctx.items.id);
  });

  test('SMOKE-04: Read the item shows the new values', async () => {
    await expectItem(ctx.items.id, VALUES);
  });

  test('SMOKE-05: Delete the item', async () => {
    const res = await itemsApi.delete(ctx.items.id);
    expectCommon(res);
    expect(res.data.errors).toBeUndefined();
    expect(res.data.data.delete_item.id).toBe(String(ctx.items.id));
  });
});
