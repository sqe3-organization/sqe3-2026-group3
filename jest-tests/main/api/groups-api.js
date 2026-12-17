const { graphql } = require('./graphql-client');
const { logger } = require('../../core/logger');

const CREATE_GROUP =
  'mutation ($board: ID!, $name: String!) { create_group(board_id: $board, group_name: $name) { id title } }';
const BOARD_GROUPS =
  'query ($ids: [ID!]) { boards(ids: $ids) { id top_group { id } groups { id title } } }';

const groupsApi = {
  async create(boardId, name) {
    const res = await graphql(CREATE_GROUP, { board: boardId, name });
    const id = res.data?.data?.create_group?.id;
    if (id) logger.info(`Group "${name}" created with id ${id} on board ${boardId}`);
    else
      logger.info(
        `Group "${name}" was not created on board ${boardId}: ${res.data?.errors?.[0]?.message ?? `HTTP ${res.status}`}`
      );
    return { res, id };
  },

  async list(boardId) {
    const res = await graphql(BOARD_GROUPS, { ids: [boardId] });
    const board = res.data?.data?.boards?.[0];
    return { res, topId: board?.top_group?.id, ids: board?.groups?.map((group) => group.id) ?? [] };
  }
};

module.exports = { groupsApi };
