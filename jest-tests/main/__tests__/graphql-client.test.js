// The GraphQL client is the only bridge between the business layer and the request manager.
const { RequestManager } = require('../../core/request-manager');
const { graphql } = require('../api/graphql-client');

describe('graphql client', () => {
  let post;

  beforeEach(() => {
    post = jest
      .spyOn(RequestManager.getInstance(), 'post')
      .mockResolvedValue({ status: 200, data: {} });
  });

  afterEach(() => jest.restoreAllMocks());

  test('sends the query and the variables to the endpoint with the token of the environment', async () => {
    await graphql('query { me { id } }', { a: 1 });
    expect(post).toHaveBeenCalledWith(
      '',
      { query: 'query { me { id } }', variables: { a: 1 } },
      {
        headers: { Authorization: 'unit-token' },
        name: 'me'
      }
    );
  });

  test('the name for the logs is the first field of a mutation', async () => {
    await graphql('mutation ($board: ID!) { create_item(board_id: $board) { id } }');
    expect(post.mock.calls[0][2].name).toBe('create_item');
  });

  test('another token can be sent for the negative tests', async () => {
    await graphql('query { me { id } }', {}, { token: 'invalid_token_123' });
    expect(post.mock.calls[0][2].headers).toEqual({ Authorization: 'invalid_token_123' });
  });

  test('token null sends the request without the Authorization header', async () => {
    await graphql('query { me { id } }', {}, { token: null });
    expect(post.mock.calls[0][2].headers).toEqual({});
  });

  test('without variables it sends an empty object and a generic name when there is no field', async () => {
    await graphql('{}');
    expect(post).toHaveBeenCalledWith(
      '',
      { query: '{}', variables: {} },
      expect.objectContaining({ name: 'graphql' })
    );
  });

  test('a complexity budget error is sent again after the seconds that monday.com asks for', async () => {
    jest.useFakeTimers();
    const budget = {
      status: 200,
      data: {
        errors: [
          {
            message: 'Complexity budget exhausted',
            extensions: { code: 'COMPLEXITY_BUDGET_EXHAUSTED', retry_in_seconds: 2 }
          }
        ]
      }
    };
    post
      .mockResolvedValueOnce(budget)
      .mockResolvedValueOnce({ status: 200, data: { data: { me: { id: '1' } } } });
    const pending = graphql('query { me { id } }');
    await jest.advanceTimersByTimeAsync(2000);
    const res = await pending;
    jest.useRealTimers();
    expect(post).toHaveBeenCalledTimes(2);
    expect(res.data.data.me.id).toBe('1');
    expect(res.schemaErrors).toEqual([]);
  });

  test('after the retries of the environment the budget error is returned to the test', async () => {
    const budget = {
      status: 200,
      data: {
        errors: [
          {
            message: 'Complexity budget exhausted',
            extensions: { code: 'COMPLEXITY_BUDGET_EXHAUSTED', retry_in_seconds: 0.01 }
          }
        ]
      }
    };
    post.mockResolvedValue(budget);
    const res = await graphql('query { me { id } }');
    expect(post).toHaveBeenCalledTimes(2); // unit.json has retries: 1
    expect(res.data.errors[0].extensions.code).toBe('COMPLEXITY_BUDGET_EXHAUSTED');
  });

  test('a query that does not match the schema is sent anyway and the errors are in res.queryErrors', async () => {
    const res = await graphql('query { not_a_field }');
    expect(post).toHaveBeenCalled();
    expect(res.queryErrors[0]).toContain('not_a_field');
  });
});
