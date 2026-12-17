const { graphql } = require('./graphql-client');
const { logger } = require('../../core/logger');

const CHANGE =
  'mutation ($board: ID!, $item: ID!, $values: JSON!, $createLabels: Boolean) ' +
  '{ change_multiple_column_values(board_id: $board, item_id: $item, column_values: $values, ' +
  'create_labels_if_missing: $createLabels) { id name } }';

// Lab 6: the other operations of monday.com that write or read column values
const UPDATED =
  '{ id name state updated_at column_values(ids: ["status", "date4", "text"]) { id type text value } }';
const CHANGE_ONE =
  'mutation ($board: ID!, $item: ID!, $column: String!, $value: JSON!, $createLabels: Boolean) ' +
  `{ change_column_value(board_id: $board, item_id: $item, column_id: $column, value: $value, create_labels_if_missing: $createLabels) ${UPDATED} }`;
const CHANGE_SIMPLE =
  'mutation ($board: ID!, $item: ID!, $column: String!, $value: String, $createLabels: Boolean) ' +
  `{ change_simple_column_value(board_id: $board, item_id: $item, column_id: $column, value: $value, create_labels_if_missing: $createLabels) ${UPDATED} }`;
const CREATE_WITH_VALUES =
  'mutation ($board: ID!, $name: String!, $values: JSON, $createLabels: Boolean, $group: String, ' +
  '$position: PositionRelative, $relativeTo: ID) { create_item(board_id: $board, item_name: $name, column_values: $values, ' +
  'create_labels_if_missing: $createLabels, group_id: $group, position_relative_method: $position, relative_to: $relativeTo) ' +
  '{ id name state created_at board { id } group { id } column_values(ids: ["status", "date4", "text"]) { id type text value } } }';
const FIND_BY_VALUES =
  'query ($board: ID!, $columns: [ItemsPageByColumnValuesQuery!], $limit: Int!, $cursor: String) ' +
  '{ items_page_by_column_values(board_id: $board, columns: $columns, limit: $limit, cursor: $cursor) { cursor items { id name } } }';
const READ_FULL =
  'query ($ids: [ID!], $limit: Int, $page: Int, $newest: Boolean, $excludeNonactive: Boolean) ' +
  '{ items(ids: $ids, limit: $limit, page: $page, newest_first: $newest, exclude_nonactive: $excludeNonactive) ' +
  '{ id name state email url relative_link created_at updated_at creator_id creator { id } subscribers { id } ' +
  'board { id } group { id } parent_item { id } subitems { id } updates { id } assets { id } ' +
  'column_values(ids: ["status", "date4", "text"]) { id type text value } } }';

const columnValuesApi = {
  // { status, date, time, text } -> column_values of monday.com
  build({ status, date, time, text }) {
    const values = {};
    if (status !== undefined) values.status = status === null ? null : { label: status };
    if (date !== undefined) values.date4 = date === null ? null : { date, ...(time && { time }) };
    if (text !== undefined) values.text = text;
    return values;
  },

  // values can be an object or a string (to send malformed JSON on purpose)
  change(boardId, itemId, values, { createLabels = false, token } = {}) {
    const json = typeof values === 'string' ? values : JSON.stringify(values);
    logger.info(`Changing column values of item ${itemId}: ${json}`);
    return graphql(CHANGE, { board: boardId, item: itemId, values: json, createLabels }, { token });
  },

  // change_column_value: one column, the value is JSON ({ date: '2026-12-24' })
  changeOne(boardId, itemId, columnId, value, { createLabels = false } = {}) {
    logger.info(`Changing column ${columnId} of item ${itemId} (JSON): ${JSON.stringify(value)}`);
    return graphql(CHANGE_ONE, {
      board: boardId,
      item: itemId,
      column: columnId,
      value: JSON.stringify(value),
      createLabels
    });
  },

  // change_simple_column_value: one column, the value is a plain string ('Done', 'Some text')
  changeSimple(boardId, itemId, columnId, value, { createLabels = true } = {}) {
    logger.info(`Changing column ${columnId} of item ${itemId} (simple): ${value}`);
    return graphql(CHANGE_SIMPLE, {
      board: boardId,
      item: itemId,
      column: columnId,
      value,
      createLabels
    });
  },

  // create_item with its column values. position: before_at / after_at of the item relativeTo
  async createItem(boardId, name, values, { createLabels, groupId, position, relativeTo } = {}) {
    const res = await graphql(CREATE_WITH_VALUES, {
      board: boardId,
      name,
      values: JSON.stringify(values),
      createLabels,
      group: groupId,
      position,
      relativeTo
    });
    const id = res.data?.data?.create_item?.id;
    logger.info(`Item "${name}" created with values ${JSON.stringify(values)} and id ${id}`);
    return { res, id };
  },

  // items_page_by_column_values: items whose columns have one of the values. With cursor, the next page
  findByValues(boardId, columns, { limit = 25, cursor } = {}) {
    logger.info(
      `Searching items of board ${boardId} by ${cursor ? 'cursor' : JSON.stringify(columns)}`
    );
    return graphql(FIND_BY_VALUES, {
      board: boardId,
      columns: columns ?? undefined,
      limit,
      cursor
    });
  },

  // items with every field of the item, for one id or a list of ids
  readItem(itemIds, { limit, page, newestFirst, excludeNonactive } = {}) {
    const ids = [itemIds].flat();
    return graphql(READ_FULL, { ids, limit, page, newest: newestFirst, excludeNonactive });
  }
};

module.exports = { columnValuesApi };
