const path = require('node:path');
const { itemsApi } = require('../../main/api/items-api');
const { loadDataset } = require('../../utils/data-loader');
const { expectRenamed, expectCreated, expectGqlError, expectItem, expectItemCount } = require('./items-assertions');

const NAME_LIMITS = path.join(__dirname, '..', 'data', 'items', 'name-limits.json');

function nameLimitRows(action, type) {
  return loadDataset(NAME_LIMITS)
    .filter((row) => row.action === action && row.type === type)
    .map((row) => ({ ...row, value: row.char.repeat(row.length) }));
}

function createWithName(ctx) {
  return async ({ value, valid }) => {
    const before = await itemsApi.count(ctx.boards.id);
    const { res, id } = await itemsApi.create(ctx.boards.id, value);
    if (valid) {
      expectCreated(res, value);
      await expectItem(id, { name: value });
    } else {
      expectGqlError(res, 'create_item');
      await expectItemCount(ctx.boards.id, before);
    }
  };
}

function renameTo(ctx) {
  return async ({ value, valid }) => {
    const { item } = await itemsApi.details(ctx.items.id);
    const res = await itemsApi.rename(ctx.boards.id, ctx.items.id, value);
    if (valid) {
      expectRenamed(res, ctx.items.id);
      await expectItem(ctx.items.id, { name: value });
    } else {
      expectGqlError(res, 'change_simple_column_value');
      await expectItem(ctx.items.id, { name: item.name });
    }
  };
}

module.exports = { nameLimitRows, createWithName, renameTo };
