const { graphql } = require('./graphql-client');
const { logger } = require('../../core/logger');

const CREATE_ITEM =
  'mutation ($board: ID!, $name: String!, $group: String, $values: JSON) ' +
  '{ create_item(board_id: $board, item_name: $name, group_id: $group, column_values: $values) { id name } }';
const CREATE_ITEM_NO_NAME = 'mutation ($board: ID!) { create_item(board_id: $board) { id name } }';
const ARCHIVE_ITEM = 'mutation ($item: ID!) { archive_item(item_id: $item) { id state } }';
const RENAME_ITEM =
  'mutation ($board: ID!, $item: ID!, $value: String!) ' +
  '{ change_simple_column_value(board_id: $board, item_id: $item, column_id: "name", value: $value) { id name } }';
const READ_DETAILS =
  'query ($ids: [ID!]) { items(ids: $ids) ' +
  '{ id name state board { id } group { id title } column_values(ids: ["status", "text"]) { id text } } }';
const ITEMS_COUNT = 'query ($ids: [ID!]) { boards(ids: $ids) { items_count } }';
const DELETE_ITEM = 'mutation ($item: ID!) { delete_item(item_id: $item) { id } }';
const READ_ITEM =
  'query ($ids: [ID!]) { items(ids: $ids) { id state column_values(ids: ["status", "date4", "text"]) { id text value } } }';
const ITEM_STATE = 'query ($ids: [ID!]) { items(ids: $ids) { id state } }';
const ITEM_FIELDS =
  'id name state created_at updated_at creator_id email relative_link url board { id } group { id title } ' +
  'column_values(ids: ["status", "text"]) { id text } creator { id } parent_item { id } subitems { id } subscribers { id } updates { id } assets { id }';
const CREATE_ITEM_FULL =
  'mutation ($board: ID!, $name: String!, $group: String, $values: JSON, $createLabels: Boolean, ' +
  '$position: PositionRelative, $relativeTo: ID) { create_item(board_id: $board, item_name: $name, group_id: $group, ' +
  `column_values: $values, create_labels_if_missing: $createLabels, position_relative_method: $position, relative_to: $relativeTo) { ${ITEM_FIELDS} } }`;
const DUPLICATE_ITEM = `mutation ($board: ID!, $item: ID, $withUpdates: Boolean) { duplicate_item(board_id: $board, item_id: $item, with_updates: $withUpdates) { ${ITEM_FIELDS} } }`;
const MOVE_TO_GROUP = `mutation ($item: ID, $group: String!) { move_item_to_group(item_id: $item, group_id: $group) { ${ITEM_FIELDS} } }`;
const MOVE_TO_BOARD =
  'mutation ($board: ID!, $group: ID!, $item: ID!, $columns: [ColumnMappingInput!]) ' +
  `{ move_item_to_board(board_id: $board, group_id: $group, item_id: $item, columns_mapping: $columns) { ${ITEM_FIELDS} } }`;
const CLEAR_UPDATES = `mutation ($item: ID!) { clear_item_updates(item_id: $item) { ${ITEM_FIELDS} } }`;
const ARCHIVE_ITEM_FULL = `mutation ($item: ID!) { archive_item(item_id: $item) { ${ITEM_FIELDS} } }`;
const DELETE_ITEM_FULL = `mutation ($item: ID!) { delete_item(item_id: $item) { ${ITEM_FIELDS} } }`;
const RENAME_ITEM_FULL =
  'mutation ($board: ID!, $item: ID!, $value: String!, $createLabels: Boolean) ' +
  '{ change_simple_column_value(board_id: $board, item_id: $item, column_id: "name", value: $value, ' +
  `create_labels_if_missing: $createLabels) { ${ITEM_FIELDS} } }`;
const LIST_ITEMS =
  'query ($ids: [ID!], $limit: Int, $page: Int, $newestFirst: Boolean, $excludeNonactive: Boolean) ' +
  '{ items(ids: $ids, limit: $limit, page: $page, newest_first: $newestFirst, exclude_nonactive: $excludeNonactive) { id name state } }';
const READ_FULL = `query ($ids: [ID!]) { items(ids: $ids) { ${ITEM_FIELDS} } }`;

const MAX_NAME_IN_LOG = 40;
const nameForLog = (name) =>
  name.length > MAX_NAME_IN_LOG
    ? `${name.slice(0, MAX_NAME_IN_LOG)}... (${name.length} characters)`
    : name;
const errorOf = (res) =>
  res.data?.errors?.[0]?.extensions?.code ?? res.data?.errors?.[0]?.message ?? `HTTP ${res.status}`;

const itemsApi = {
  async create(boardId, name, values = {}, { groupId, token } = {}) {
    const res = await graphql(
      CREATE_ITEM,
      { board: boardId, name, group: groupId, values: JSON.stringify(values) },
      { token }
    );
    const id = res.data?.data?.create_item?.id;
    if (id) logger.info(`Item "${nameForLog(name)}" created with id ${id} on board ${boardId}`);
    else
      logger.info(
        `Item "${nameForLog(name)}" was not created on board ${boardId}: ${errorOf(res)}`
      );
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
    if (renamed && !res.data.errors)
      logger.info(
        `Item ${itemId} renamed to "${nameForLog(value)}", monday.com answered "${nameForLog(renamed.name)}"`
      );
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

  async createFull(boardId, name, { values, groupId, createLabels, position, relativeTo } = {}) {
    const json = values && JSON.stringify(values);
    const variables = {
      board: boardId,
      name,
      group: groupId,
      values: json,
      createLabels,
      position,
      relativeTo
    };
    const res = await graphql(CREATE_ITEM_FULL, variables);
    const item = res.data?.data?.create_item;
    if (item)
      logger.info(
        `Item "${nameForLog(name)}" created with id ${item.id} in group ${item.group?.id}${position ? ` ${position} item ${relativeTo}` : ''}`
      );
    else
      logger.info(
        `Item "${nameForLog(name)}" was not created on board ${boardId}: ${errorOf(res)}`
      );
    return { res, item };
  },

  async duplicate(boardId, itemId, { withUpdates } = {}) {
    const res = await graphql(DUPLICATE_ITEM, { board: boardId, item: itemId, withUpdates });
    const item = res.data?.data?.duplicate_item;
    if (item) logger.info(`Item ${itemId} duplicated as item ${item.id}`);
    else logger.info(`Item ${itemId} was not duplicated: ${errorOf(res)}`);
    return { res, item };
  },

  async moveToGroup(itemId, groupId) {
    const res = await graphql(MOVE_TO_GROUP, { item: itemId, group: groupId });
    const item = res.data?.data?.move_item_to_group;
    if (item) logger.info(`Item ${itemId} moved to group ${item.group?.id}`);
    else logger.info(`Item ${itemId} was not moved to group ${groupId}: ${errorOf(res)}`);
    return { res, item };
  },

  async moveToBoard(itemId, boardId, groupId, columns) {
    const res = await graphql(MOVE_TO_BOARD, {
      board: boardId,
      group: groupId,
      item: itemId,
      columns
    });
    const item = res.data?.data?.move_item_to_board;
    if (item)
      logger.info(`Item ${itemId} moved to board ${item.board?.id}, group ${item.group?.id}`);
    else logger.info(`Item ${itemId} was not moved to board ${boardId}: ${errorOf(res)}`);
    return { res, item };
  },

  async clearUpdates(itemId) {
    const res = await graphql(CLEAR_UPDATES, { item: itemId });
    const item = res.data?.data?.clear_item_updates;
    if (item) logger.info(`Updates of item ${itemId} cleared`);
    else logger.info(`Updates of item ${itemId} were not cleared: ${errorOf(res)}`);
    return { res, item };
  },

  async archiveFull(itemId) {
    const res = await graphql(ARCHIVE_ITEM_FULL, { item: itemId });
    const item = res.data?.data?.archive_item;
    if (item) logger.info(`Item ${itemId} archived`);
    else logger.info(`Item ${itemId} was not archived: ${errorOf(res)}`);
    return { res, item };
  },

  async deleteFull(itemId) {
    const res = await graphql(DELETE_ITEM_FULL, { item: itemId });
    const item = res.data?.data?.delete_item;
    if (item) logger.info(`Item ${itemId} deleted`);
    else logger.info(`Item ${itemId} was not deleted: ${errorOf(res)}`);
    return { res, item };
  },

  async renameFull(boardId, itemId, value, { createLabels } = {}) {
    const res = await graphql(RENAME_ITEM_FULL, {
      board: boardId,
      item: itemId,
      value,
      createLabels
    });
    const item = res.data?.data?.change_simple_column_value;
    if (item && !res.data.errors)
      logger.info(
        `Item ${itemId} renamed to "${nameForLog(value)}", monday.com answered "${nameForLog(item.name)}"`
      );
    else logger.info(`Item ${itemId} was not renamed to "${nameForLog(value)}": ${errorOf(res)}`);
    return { res, item };
  },

  async list({ ids, limit, page, newestFirst, excludeNonactive, token } = {}) {
    const res = await graphql(
      LIST_ITEMS,
      { ids, limit, page, newestFirst, excludeNonactive },
      { token }
    );
    return { res, items: res.data?.data?.items };
  },

  async readFull(itemId) {
    const res = await graphql(READ_FULL, { ids: [itemId] });
    return { res, item: res.data?.data?.items?.[0] };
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
      raw
    };
    return { res, item, values };
  }
};

module.exports = { itemsApi };
