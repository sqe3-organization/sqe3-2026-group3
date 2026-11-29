// The GraphQL client is the only bridge between the business layer and the request manager.
const { RequestManager } = require('../../core/request-manager');
const { graphql } = require('../api/graphql-client');

describe('graphql client', () => {
  let post;

  beforeEach(() => {
    post = jest.spyOn(RequestManager.getInstance(), 'post').mockResolvedValue({ status: 200, data: {} });
  });

  afterEach(() => jest.restoreAllMocks());

  test('sends the query and the variables to the endpoint with the token of the environment', async () => {
    await graphql('query { me { id } }', { a: 1 });
    expect(post).toHaveBeenCalledWith('', { query: 'query { me { id } }', variables: { a: 1 } }, {
      headers: { Authorization: 'unit-token' },
      name: 'me',
    });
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
    expect(post).toHaveBeenCalledWith('', { query: '{}', variables: {} }, expect.objectContaining({ name: 'graphql' }));
  });
});
