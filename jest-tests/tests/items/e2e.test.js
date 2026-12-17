const { itemsApi } = require('../../main/api/items-api');
const { columnValuesApi } = require('../../main/api/column-values-api');
const { createContext } = require('../support/context');
const { useTestBoard, useTestGroups, useDelay } = require('../support/hooks');
const {
  expectOk,
  expectCreated,
  expectGqlError,
  expectItem,
  expectItemGone
} = require('../support/items-assertions');

const ctx = createContext();
const NAME = 'AT - E2E item';
const RENAMED = 'AT - E2E renamed';
const INITIAL = { status: 'Working on it', text: 'Initial text' };

describe('TC-ITEMS-016: Full CRUD flow of an item', () => {
  useTestBoard(ctx);
  useTestGroups(ctx);
  useDelay();

  test('Step 1: Create item', async () => {
    const { res, id } = await itemsApi.create(ctx.boards.id, NAME, columnValuesApi.build(INITIAL), {
      groupId: ctx.groups.secondId
    });
    ctx.items = { id };
    expectCreated(res, NAME);
  });

  test('Step 2: Read the new item', async () => {
    await expectItem(ctx.items.id, { name: NAME, groupId: ctx.groups.secondId, ...INITIAL });
  });

  test('Step 3: Rename item', async () => {
    const res = await itemsApi.rename(ctx.boards.id, ctx.items.id, RENAMED);
    expectOk(res);
    expect(res.data.data.change_simple_column_value.name).toBe(RENAMED);
  });

  test('Step 4: Read the renamed item', async () => {
    await expectItem(ctx.items.id, { name: RENAMED, ...INITIAL });
  });

  test('Step 5: Delete item', async () => {
    const res = await itemsApi.delete(ctx.items.id);
    expectOk(res);
    expect(res.data.data.delete_item.id).toBe(ctx.items.id);
  });

  test('Step 6: Check item state', async () => {
    await expectItemGone(ctx.items.id);
  });

  test.failing('Step 7: Rename the deleted item returns an error [BUG-ITEMS-02]', async () => {
    const res = await itemsApi.rename(ctx.boards.id, ctx.items.id, 'AT - Should fail');
    expectGqlError(res, 'change_simple_column_value');
  });
});
