const path = require('node:path');
const { itemsApi } = require('../../main/api/items-api');
const { columnValuesApi } = require('../../main/api/column-values-api');
const { uniqueName } = require('../../core/fake-data');
const { loadDataset } = require('../../utils/data-loader');
const { createContext } = require('../support/context');
const { useTestBoard, useTestGroups, useDelay } = require('../support/hooks');
const { expectCreated, expectGqlError, expectRejected, expectItem, expectItemCount } = require('../support/items-assertions');
const { eachRow } = require('../support/data-driven');

const DATA = path.join(__dirname, '..', 'data', 'items');
const INVALID_TOKEN = 'invalid_token_123';
const SPECIAL_NAME = 'Ñandú QA #1 <test> & "quotes"';
const ctx = createContext();

const limitRows = loadDataset(path.join(DATA, 'name-limits.json'))
  .filter((row) => row.action === 'create')
  .map((row) => ({ ...row, value: row.char.repeat(row.length) }));

async function nameLimit({ value, valid }) {
  const before = await itemsApi.count(ctx.boards.id);
  const { res, id } = await itemsApi.create(ctx.boards.id, value);
  if (valid) {
    expectCreated(res, value);
    await expectItem(id, { name: value });
  } else {
    expectGqlError(res, 'create_item');
    await expectItemCount(ctx.boards.id, before);
  }
}

describe('Items - create_item', () => {
  useTestBoard(ctx);
  useTestGroups(ctx);
  useDelay();

  test('TC-ITEMS-001: Create item with board_id and item_name returns the item id and the same name', async () => {
    const name = uniqueName('item');
    const { res } = await itemsApi.create(ctx.boards.id, name);
    expectCreated(res, name);
  });

  test('TC-ITEMS-003: Create item with group_id places it in that group', async () => {
    const { res, id } = await itemsApi.create(ctx.boards.id, uniqueName('item'), {}, { groupId: ctx.groups.secondId });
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
    const { res, id } = await itemsApi.create(ctx.boards.id, uniqueName('item'), body, { groupId: ctx.groups.secondId });
    expectCreated(res);
    await expectItem(id, values);
  });

  test.failing('TC-ITEMS-006: Item name with special characters is saved the same [BUG-ITEMS-01]', async () => {
    const { res, id } = await itemsApi.create(ctx.boards.id, SPECIAL_NAME);
    expectCreated(res, SPECIAL_NAME);
    await expectItem(id, { name: SPECIAL_NAME });
  });

  describe('name limits (dataset)', () => {
    eachRow(limitRows, '$id: $title', nameLimit);
  });

  test('TC-ITEMS-009: Create item without item_name returns an error', async () => {
    const before = await itemsApi.count(ctx.boards.id);
    const res = await itemsApi.createWithoutName(ctx.boards.id);
    expectGqlError(res, 'create_item', { message: 'item_name', statuses: [200, 400] });
    await expectItemCount(ctx.boards.id, before);
  });

  test('TC-ITEMS-011: Create item with a board_id that does not exist returns an error', async () => {
    const { res } = await itemsApi.create('1', 'Ghost item');
    expectGqlError(res, 'create_item', { code: 'InvalidBoardIdException' });
  });

  test('TC-ITEMS-012: Create item with a group_id that does not exist returns an error', async () => {
    const before = await itemsApi.count(ctx.boards.id);
    const { res } = await itemsApi.create(ctx.boards.id, uniqueName('item'), {}, { groupId: 'fake_group_123' });
    expectGqlError(res, 'create_item');
    await expectItemCount(ctx.boards.id, before);
  });

  test('TC-ITEMS-013: Create item with an invalid token is rejected', async () => {
    const before = await itemsApi.count(ctx.boards.id);
    const { res } = await itemsApi.create(ctx.boards.id, uniqueName('item'), {}, { token: INVALID_TOKEN });
    expectRejected(res, { code: 'NOT_AUTHENTICATED' });
    await expectItemCount(ctx.boards.id, before);
  });

  test('TC-ITEMS-014: Create item without the Authorization header is rejected', async () => {
    const before = await itemsApi.count(ctx.boards.id);
    const { res } = await itemsApi.create(ctx.boards.id, uniqueName('item'), {}, { token: null });
    expectRejected(res);
    await expectItemCount(ctx.boards.id, before);
  });
});
