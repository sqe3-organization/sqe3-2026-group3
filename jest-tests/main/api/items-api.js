const { graphql } = require('./graphql-client');
const { logger } = require('../../core/logger');

const CREATE_ITEM = 'mutation ($board: ID!, $name: String!, $group: String, $values: JSON) '
  + '{ create_item(board_id: $board, item_name: $name, group_id: $group, column_values: $values) { id name } }';
const CREATE_ITEM_NO_NAME = 'mutation ($board: ID!) { create_item(board_id: $board) { id name } }';
const ARCHIVE_ITEM = 'mutation ($item: ID!) { archive_item(item_id: $item) { id state } }';
const RENAME_ITEM = 'mutation ($board: ID!, $item: ID!, $value: String!) '
  + '{ change_simple_column_value(board_id: $board, item_id: $item, column_id: "name", value: $value) { id name } }';
const READ_DETAILS = 'query ($ids: [ID!]) { items(ids: $ids) '
  + '{ id name state board { id } group { id title } column_values(ids: ["status", "text"]) { id text } } }';
const ITEMS_COUNT = 'query ($ids: [ID!]) { boards(ids: $ids) { items_count } }';
const DELETE_ITEM = 'mutation ($item: ID!) { delete_item(item_id: $item) { id } }';
const READ_ITEM = 'query ($ids: [ID!]) { items(ids: $ids) { id state column_values(ids: ["status", "date4", "text"]) { id text value } } }';
const ITEM_STATE = 'query ($ids: [ID!]) { items(ids: $ids) { id state } }';

const MAX_NAME_IN_LOG = 40;
const nameForLog = (name) => (name.length > MAX_NAME_IN_LOG ? `${name.slice(0, MAX_NAME_IN_LOG)}... (${name.length} characters)` : name);
const errorOf = (res) => res.data?.errors?.[0]?.extensions?.code ?? res.data?.errors?.[0]?.message ?? `HTTP ${res.status}`;

const itemsApi = {
  async create(boardId, name, values = {}, { groupId, token } = {}) {
    const res = await graphql(CREATE_ITEM, { board: boardId, name, group: groupId, values: JSON.stringify(values) }, { token });
    const id = res.data?.data?.create_item?.id;
    if (id) logger.info(`Item "${nameForLog(name)}" created with id ${id} on board ${boardId}`);
    else logger.info(`Item "${nameForLog(name)}" was not created on board ${boardId}: ${errorOf(res)}`);
    return { res, id };
  },

  async delete(itemId) {
    const res = await graphql(DELETE_ITEM, { item: itemId });
    if (res.data?.data?.delete_item?.id) logger.info(`Item ${itemId} deleted`);
    else logger.info(`Item ${itemId} was not deleted: ${errorOf(res)}`);
    return res;
  },

  createWithoutName(boardId) {
    logger.info(`Creating an item without item_name on board ${boardId}`);
    return graphql(CREATE_ITEM_NO_NAME, { board: boardId });
  },

  async rename(boardId, itemId, value, { token } = {}) {
    const res = await graphql(RENAME_ITEM, { board: boardId, item: itemId, value }, { token });
    const renamed = res.data?.data?.change_simple_column_value;
    if (renamed && !res.data.errors) logger.info(`Item ${itemId} renamed to "${nameForLog(value)}", monday.com answered "${nameForLog(renamed.name)}"`);
    else logger.info(`Item ${itemId} was not renamed to "${nameForLog(value)}": ${errorOf(res)}`);
    return res;
  },

  async archive(itemId) {
    const res = await graphql(ARCHIVE_ITEM, { item: itemId });
    if (res.data?.data?.archive_item?.id) logger.info(`Item ${itemId} archived`);
    else logger.info(`Item ${itemId} was not archived: ${errorOf(res)}`);
    return res;
  },

  async details(itemId) {
    const res = await graphql(READ_DETAILS, { ids: [itemId] });
    return { res, item: res.data?.data?.items?.[0] };
  },

  async count(boardId) {
    const res = await graphql(ITEMS_COUNT, { ids: [boardId] });
    return res.data.data.boards[0].items_count;
  },

  read(itemId) {
    return graphql(READ_ITEM, { ids: [itemId] });
  },

  state(itemId) {
    return graphql(ITEM_STATE, { ids: [itemId] });
  },

  // reads the item and returns its columns in a simple form
  async readColumns(itemId) {
    const res = await this.read(itemId);
    const item = res.data?.data?.items?.[0];
    if (!item) return { res, item, values: null };
    const raw = Object.fromEntries(item.column_values.map((c) => [c.id, c]));
    const date = raw.date4.value ? JSON.parse(raw.date4.value) : {};
    const values = {
      state: item.state,
      status: raw.status.text,
      date: date.date ?? null,
      time: date.time ?? null,
      text: raw.text.text,
      raw,
    };
    return { res, item, values };
  },
};

module.exports = { itemsApi };
