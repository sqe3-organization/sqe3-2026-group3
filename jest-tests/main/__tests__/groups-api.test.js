const { RequestManager } = require('../../core/request-manager');
const { logger } = require('../../core/logger');
const { groupsApi } = require('../api/groups-api');

describe('groups api', () => {
  let post;
  let info;

  beforeEach(() => {
    post = jest.spyOn(RequestManager.getInstance(), 'post');
    info = jest.spyOn(logger, 'info');
  });

  afterEach(() => jest.restoreAllMocks());

  test('create sends create_group with the board and the name and returns the id', async () => {
    post.mockResolvedValue({
      status: 200,
      data: { data: { create_group: { id: 'group_1', title: 'Second group' } } }
    });
    const { id } = await groupsApi.create('5', 'Second group');
    expect(post.mock.calls[0][1].variables).toEqual({ board: '5', name: 'Second group' });
    expect(id).toBe('group_1');
    expect(info).toHaveBeenLastCalledWith(
      'Group "Second group" created with id group_1 on board 5'
    );
  });

  test('create rejected logs the message of monday.com, or the status when there is none', async () => {
    post
      .mockResolvedValueOnce({ status: 200, data: { errors: [{ message: 'Board not found' }] } })
      .mockResolvedValueOnce({ status: 500, data: {} });
    expect((await groupsApi.create('1', 'Group')).id).toBeUndefined();
    expect(info).toHaveBeenLastCalledWith(
      'Group "Group" was not created on board 1: Board not found'
    );
    await groupsApi.create('1', 'Group');
    expect(info).toHaveBeenLastCalledWith('Group "Group" was not created on board 1: HTTP 500');
  });

  test('list returns the top group and the ids of every group', async () => {
    post.mockResolvedValue({
      status: 200,
      data: {
        data: {
          boards: [
            {
              id: '5',
              top_group: { id: 'top' },
              groups: [
                { id: 'top', title: 'Top' },
                { id: 'other', title: 'Other' }
              ]
            }
          ]
        }
      }
    });
    const { topId, ids } = await groupsApi.list('5');
    expect(topId).toBe('top');
    expect(ids).toEqual(['top', 'other']);
  });

  test('list of a board that does not exist returns no top group and no ids', async () => {
    post.mockResolvedValue({ status: 200, data: { data: { boards: [] } } });
    expect(await groupsApi.list('1')).toMatchObject({ topId: undefined, ids: [] });
  });
});
