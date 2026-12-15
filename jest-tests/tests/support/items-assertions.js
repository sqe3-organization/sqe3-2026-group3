const { expectCommon, expectSchema } = require('./assertions');
const { itemsApi } = require('../../main/api/items-api');

function expectOk(res) {
  expectCommon(res);
  expect(res.status).toBe(200);
  expect(res.data.errors).toBeUndefined();
}

function expectCreated(res, name) {
  expectOk(res);
  expectSchema('createItemOk', res.data);
  if (name !== undefined) expect(res.data.data.create_item.name).toBe(name);
  return res.data.data.create_item.id;
}

function expectRenamed(res, itemId, name) {
  expectOk(res);
  expectSchema('renameItemOk', res.data);
  expect(res.data.data.change_simple_column_value.id).toBe(String(itemId));
  if (name !== undefined) expect(res.data.data.change_simple_column_value.name).toBe(name);
}

function expectDeleted(res, itemId) {
  expectOk(res);
  expectSchema('deleteItemOk', res.data);
  expect(res.data.data.delete_item.id).toBe(String(itemId));
}

function expectArchived(res, itemId) {
  expectOk(res);
  expectSchema('archiveItemOk', res.data);
  expect(res.data.data.archive_item.id).toBe(String(itemId));
}

function expectItemList(res, length) {
  expectOk(res);
  expectSchema('itemsList', res.data);
  if (length !== undefined) expect(res.data.data.items).toHaveLength(length);
  return res.data.data.items;
}

function expectGqlError(res, field, { message, code, statuses = [200] } = {}) {
  expectCommon(res);
  expect(statuses).toContain(res.status);
  expectSchema('errorResponse', res.data);
  if (message) expect(res.data.errors[0].message).toContain(message);
  if (code) expect(res.data.errors[0].extensions.code).toBe(code);
  expect(res.data.data?.[field] ?? null).toBeNull();
}

function expectRejected(res, { code } = {}) {
  expectCommon(res);
  expect(res.status).toBe(401);
  expectSchema('errorResponse', res.data);
  if (code) expect(res.data.errors[0].extensions.code).toBe(code);
  expect(res.data.data).toBeUndefined();
}

function columnText(item, columnId) {
  return item.column_values.find((column) => column.id === columnId)?.text;
}

async function expectItem(itemId, expected) {
  const { res, item } = await itemsApi.details(itemId);
  expect(res.status).toBe(200);
  expectSchema('itemDetails', item);
  const actual = {
    name: item.name,
    state: item.state,
    boardId: item.board.id,
    groupId: item.group.id,
    status: columnText(item, 'status'),
    text: columnText(item, 'text'),
  };
  expect(Object.fromEntries(Object.keys(expected).map((key) => [key, actual[key]]))).toEqual(expected);
  return item;
}

async function expectItemCount(boardId, expected) {
  expect(await itemsApi.count(boardId)).toBe(expected);
}

async function expectItemGone(itemId) {
  const res = await itemsApi.state(itemId);
  expect(res.status).toBe(200);
  expect(res.data.data.items[0]?.state ?? 'deleted').toBe('deleted');
}

module.exports = {
  expectOk,
  expectCreated,
  expectRenamed,
  expectDeleted,
  expectArchived,
  expectItemList,
  expectGqlError,
  expectRejected,
  expectItem,
  expectItemCount,
  expectItemGone,
  columnText,
};
