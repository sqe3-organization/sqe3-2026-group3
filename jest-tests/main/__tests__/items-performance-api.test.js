const { RequestManager } = require('../../core/request-manager');
const { itemsPerformanceApi } = require('../api/items-performance-api');

const sent = (post) => post.mock.calls[0];

describe('items performance api', () => {
  let post;

  beforeEach(() => {
    post = jest.spyOn(RequestManager.getInstance(), 'post');
  });

  afterEach(() => jest.restoreAllMocks());

  test('has three read queries of growing size', () => {
    expect(itemsPerformanceApi.queries).toEqual(['itemById', 'itemDetails', 'boardItemsPage']);
  });

  test('itemById sends the items query once, without retries and with the token', async () => {
    post.mockResolvedValue({ status: 200, data: { data: { items: [{ id: '7', name: 'AT - item', state: 'active' }] } } });
    const res = await itemsPerformanceApi.send('itemById', { itemId: '7', boardId: '5' });
    const [url, body, options] = sent(post);
    expect(url).toBe('');
    expect(body.query).toContain('items(ids: $ids) { id name state }');
    expect(body.variables).toEqual({ ids: ['7'] });
    expect(options).toEqual({ headers: { Authorization: 'unit-token' }, name: 'perf items itemById', retries: 0 });
    expect(res.isError).toBe(false);
    expect(res.size).toBe(JSON.stringify(res.data).length);
  });

  test('itemDetails asks for every column value of the item', async () => {
    post.mockResolvedValue({ status: 200, data: { data: { items: [] } } });
    await itemsPerformanceApi.send('itemDetails', { itemId: '7' });
    const [, body] = sent(post);
    expect(body.query).toContain('column_values { id type text value }');
    expect(body.variables).toEqual({ ids: ['7'] });
  });

  test('boardItemsPage reads one page of 25 items of the board', async () => {
    post.mockResolvedValue({ status: 200, data: { data: { boards: [{ items_page: { cursor: null, items: [] } }] } } });
    await itemsPerformanceApi.send('boardItemsPage', { boardId: '5', itemId: '7' });
    const [, body] = sent(post);
    expect(body.query).toContain('items_page(limit: $limit)');
    expect(body.variables).toEqual({ ids: ['5'], limit: 25 });
  });

  test('a 200 with GraphQL errors, like the complexity budget, is marked as an error', async () => {
    post.mockResolvedValue({ status: 200, data: { errors: [{ message: 'Complexity budget exhausted', extensions: { code: 'COMPLEXITY_BUDGET_EXHAUSTED' } }] } });
    const res = await itemsPerformanceApi.send('itemById', { itemId: '7' });
    expect(res.isError).toBe(true);
  });

  test('an answer without body has size 2 and is not a GraphQL error', async () => {
    post.mockResolvedValue({ status: 429 });
    const res = await itemsPerformanceApi.send('itemById', { itemId: '7' });
    expect([res.isError, res.size]).toEqual([false, 2]);
  });
});
