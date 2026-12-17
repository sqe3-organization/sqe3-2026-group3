const { RequestManager } = require('../../core/request-manager');
const { logger } = require('../../core/logger');
const { itemsApi } = require('../api/items-api');

const ok = (data) => ({ status: 200, data: { data } });
const gqlError = (code) => ({
  status: 200,
  data: { errors: [{ message: code, extensions: { code } }] }
});
const sent = (post, call = 0) => post.mock.calls[call][1];
const lastInfo = (info) => info.mock.calls.at(-1)[0];

describe('items api', () => {
  let post;
  let info;

  beforeEach(() => {
    post = jest.spyOn(RequestManager.getInstance(), 'post');
    info = jest.spyOn(logger, 'info');
  });

  afterEach(() => jest.restoreAllMocks());

  test('create sends create_item with the board, name, group and the column values as JSON text', async () => {
    post.mockResolvedValue(ok({ create_item: { id: '10', name: 'AT - item' } }));
    const { id } = await itemsApi.create(
      '5',
      'AT - item',
      { text: 'Hello' },
      { groupId: 'group_1' }
    );
    expect(sent(post).query).toContain(
      'create_item(board_id: $board, item_name: $name, group_id: $group'
    );
    expect(sent(post).variables).toEqual({
      board: '5',
      name: 'AT - item',
      group: 'group_1',
      values: '{"text":"Hello"}'
    });
    expect(id).toBe('10');
    expect(lastInfo(info)).toBe('Item "AT - item" created with id 10 on board 5');
  });

  test('create with token null sends the request without the Authorization header', async () => {
    post.mockResolvedValue({
      status: 401,
      data: {
        errors: [{ message: 'Not Authenticated', extensions: { code: 'NOT_AUTHENTICATED' } }]
      }
    });
    await itemsApi.create('5', 'AT - item', {}, { token: null });
    expect(post.mock.calls[0][2].headers).toEqual({});
  });

  test('create rejected by monday.com returns no id and logs the error code', async () => {
    post.mockResolvedValue(gqlError('InvalidBoardIdException'));
    const { id } = await itemsApi.create('1', 'Ghost item');
    expect(id).toBeUndefined();
    expect(lastInfo(info)).toBe(
      'Item "Ghost item" was not created on board 1: InvalidBoardIdException'
    );
  });

  test('a long name is cut in the log and shows its length', async () => {
    post.mockResolvedValue(gqlError('ItemNameTooLongException'));
    await itemsApi.create('5', 'A'.repeat(256));
    expect(lastInfo(info)).toBe(
      `Item "${'A'.repeat(40)}... (256 characters)" was not created on board 5: ItemNameTooLongException`
    );
  });

  test('an error without a code logs the HTTP status', async () => {
    post.mockResolvedValue({ status: 500, data: {} });
    await itemsApi.create('5', 'AT - item');
    expect(lastInfo(info)).toBe('Item "AT - item" was not created on board 5: HTTP 500');
  });

  test('createWithoutName sends create_item without the item_name argument', async () => {
    post.mockResolvedValue(gqlError('argumentLiteralsIncompatible'));
    await itemsApi.createWithoutName('5');
    expect(sent(post).query).not.toContain('item_name');
    expect(sent(post).variables).toEqual({ board: '5' });
  });

  test('rename changes the name column with change_simple_column_value', async () => {
    post.mockResolvedValue(ok({ change_simple_column_value: { id: '10', name: 'New name' } }));
    await itemsApi.rename('5', '10', 'New name');
    expect(sent(post).query).toContain('column_id: "name"');
    expect(sent(post).variables).toEqual({ board: '5', item: '10', value: 'New name' });
    expect(lastInfo(info)).toBe('Item 10 renamed to "New name", monday.com answered "New name"');
  });

  test('rename shows in the log when monday.com keeps the old name', async () => {
    post.mockResolvedValue(ok({ change_simple_column_value: { id: '10', name: 'Old name' } }));
    await itemsApi.rename('5', '10', 'B'.repeat(256));
    expect(lastInfo(info)).toBe(
      `Item 10 renamed to "${'B'.repeat(40)}... (256 characters)", monday.com answered "Old name"`
    );
  });

  test('rename rejected logs the error and can use another token', async () => {
    post.mockResolvedValue(gqlError('ColumnValueException'));
    await itemsApi.rename('5', '10', '', { token: 'invalid_token_123' });
    expect(post.mock.calls[0][2].headers).toEqual({ Authorization: 'invalid_token_123' });
    expect(lastInfo(info)).toBe('Item 10 was not renamed to "": ColumnValueException');
  });

  test('delete logs deleted only when monday.com returns the id', async () => {
    post
      .mockResolvedValueOnce(ok({ delete_item: { id: '10' } }))
      .mockResolvedValueOnce(gqlError('InvalidItemIdException'));
    await itemsApi.delete('10');
    expect(lastInfo(info)).toBe('Item 10 deleted');
    await itemsApi.delete('1');
    expect(lastInfo(info)).toBe('Item 1 was not deleted: InvalidItemIdException');
  });

  test('archive sends archive_item and logs the result', async () => {
    post
      .mockResolvedValueOnce(ok({ archive_item: { id: '10', state: 'archived' } }))
      .mockResolvedValueOnce(gqlError('InvalidItemIdException'));
    await itemsApi.archive('10');
    expect(sent(post).variables).toEqual({ item: '10' });
    expect(lastInfo(info)).toBe('Item 10 archived');
    await itemsApi.archive('1');
    expect(lastInfo(info)).toBe('Item 1 was not archived: InvalidItemIdException');
  });

  test('details returns the first item of the response', async () => {
    const item = {
      id: '10',
      name: 'AT - item',
      state: 'active',
      board: { id: '5' },
      group: { id: 'g', title: 'Group' },
      column_values: []
    };
    post.mockResolvedValue(ok({ items: [item] }));
    const res = await itemsApi.details('10');
    expect(sent(post).variables).toEqual({ ids: ['10'] });
    expect(res.item).toEqual(item);
  });

  test('details of an item that does not exist returns no item', async () => {
    post.mockResolvedValue(ok({ items: [] }));
    expect((await itemsApi.details('1')).item).toBeUndefined();
  });

  test('count returns items_count of the board', async () => {
    post.mockResolvedValue(ok({ boards: [{ items_count: 3 }] }));
    expect(await itemsApi.count('5')).toBe(3);
    expect(sent(post).variables).toEqual({ ids: ['5'] });
  });

  test('state asks only the id and the state of the item', async () => {
    post.mockResolvedValue(ok({ items: [{ id: '10', state: 'deleted' }] }));
    await itemsApi.state('10');
    expect(sent(post).query).toContain('items(ids: $ids) { id state }');
  });

  test('readColumns turns the column values into status, date, time and text', async () => {
    post.mockResolvedValue(
      ok({
        items: [
          {
            id: '10',
            state: 'active',
            column_values: [
              { id: 'status', text: 'Done', value: '{"index":1}' },
              { id: 'date4', text: '2026-11-15', value: '{"date":"2026-11-15","time":"14:30:00"}' },
              { id: 'text', text: 'Hello', value: '"Hello"' }
            ]
          }
        ]
      })
    );
    const { values } = await itemsApi.readColumns('10');
    expect(values).toMatchObject({
      state: 'active',
      status: 'Done',
      date: '2026-11-15',
      time: '14:30:00',
      text: 'Hello'
    });
  });

  test('readColumns with an empty date returns null date and time, and no values for an item that does not exist', async () => {
    post
      .mockResolvedValueOnce(
        ok({
          items: [
            {
              id: '10',
              state: 'active',
              column_values: [
                { id: 'status', text: '', value: null },
                { id: 'date4', text: '', value: null },
                { id: 'text', text: '', value: null }
              ]
            }
          ]
        })
      )
      .mockResolvedValueOnce(ok({ items: [] }));
    expect((await itemsApi.readColumns('10')).values).toMatchObject({ date: null, time: null });
    expect((await itemsApi.readColumns('1')).values).toBeNull();
  });
});
