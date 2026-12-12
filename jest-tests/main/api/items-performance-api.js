const { RequestManager } = require('../../core/request-manager');
const { config } = require('../../utils/env');

const FULL_ITEM = 'id name state created_at updated_at creator_id relative_link url board { id name } group { id title color } '
  + 'column_values { id type text value } subscribers { id name } updates { id body }';

const QUERIES = {
  itemById: {
    query: 'query ($ids: [ID!]) { items(ids: $ids) { id name state } }',
    variables: ({ itemId }) => ({ ids: [itemId] }),
  },
  itemDetails: {
    query: `query ($ids: [ID!]) { items(ids: $ids) { ${FULL_ITEM} } }`,
    variables: ({ itemId }) => ({ ids: [itemId] }),
  },
  boardItemsPage: {
    query: `query ($ids: [ID!], $limit: Int!) { boards(ids: $ids) { items_page(limit: $limit) { cursor items { ${FULL_ITEM} } } } }`,
    variables: ({ boardId, limit = 25 }) => ({ ids: [boardId], limit }),
  },
};

const itemsPerformanceApi = {
  queries: Object.keys(QUERIES),

  async send(name, ids) {
    const { query, variables } = QUERIES[name];
    const res = await RequestManager.getInstance().post('', { query, variables: variables(ids) }, {
      headers: { Authorization: config.token },
      name: `perf items ${name}`,
      retries: 0,
    });
    res.isError = Boolean(res.data?.errors?.length);
    res.size = JSON.stringify(res.data ?? '').length;
    return res;
  },
};

module.exports = { itemsPerformanceApi };
