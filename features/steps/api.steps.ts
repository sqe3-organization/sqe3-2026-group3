import { strict as assert } from 'node:assert';
import { After, Before, Given, Then, When, setWorldConstructor, World } from '@cucumber/cucumber';
import { RequestManager } from '../../src/core/RequestManager';
import { AuthRole, GqlResult } from '../../src/core/types';
import { BoardService } from '../../src/services/BoardService';
import { testName } from '../../src/utils/names';

class ApiWorld extends World {
  readonly boards = new BoardService();
  result?: GqlResult;
  boardId?: string;
  boardName?: string;
  authRole: AuthRole = 'valid';
}

setWorldConstructor(ApiWorld);

Before(function (this: ApiWorld) {
  RequestManager.resetInstance();
  this.result = undefined;
  this.boardId = undefined;
  this.authRole = 'valid';
});

After(async function (this: ApiWorld) {
  if (this.boardId) await this.boards.delete(this.boardId);
  RequestManager.resetInstance();
});

Given('the valid API token is configured', function (this: ApiWorld) {
  assert.ok(process.env.API_TOKEN);
});

Given('an invalid API token is selected', function (this: ApiWorld) {
  assert.ok(process.env.INVALID_TOKEN || 'invalid_token_123');
  this.authRole = 'invalid';
});

Given('a unique private board name is prepared', function (this: ApiWorld) {
  this.boardName = testName('BDD private board');
});

When('the client requests the current user', async function (this: ApiWorld) {
  this.result = await this.boards.me(this.authRole);
});

When(
  'the client requests the current user without creating a session',
  async function (this: ApiWorld) {
    this.result = await this.boards.me(this.authRole);
  }
);

When(
  'the client requests the current user as operation {string}',
  async function (this: ApiWorld, operation: string) {
    this.result = await RequestManager.getInstance().send(
      'query { me { id name email } }',
      {},
      {
        operation
      }
    );
  }
);

When('the client creates a private board', async function (this: ApiWorld) {
  this.result = await this.boards.create({ name: this.boardName ?? '', kind: 'private' });
  this.boardId = BoardService.idFrom(this.result);
});

Then('the API responds with HTTP {int}', function (this: ApiWorld, status: number) {
  assert.equal(this.result?.status, status);
});

Then('the response contains the authenticated user', function (this: ApiWorld) {
  const user = this.result?.body.data?.me;
  assert.ok(user && typeof user.id === 'string' && typeof user.name === 'string');
});

Then('the response reports an authentication error', function (this: ApiWorld) {
  assert.equal(this.result?.body.errors?.[0].extensions?.code, 'NOT_AUTHENTICATED');
});

Then('the response contains a non-empty user ID', function (this: ApiWorld) {
  const id = this.result?.body.data?.me.id;
  assert.ok(typeof id === 'string' && id.length > 0);
});

Then("the response contains the user's name and email", function (this: ApiWorld) {
  assert.ok(typeof this.result?.body.data?.me.name === 'string');
  assert.ok(typeof this.result?.body.data?.me.email === 'string');
});

Then('the response content type is JSON', function (this: ApiWorld) {
  assert.ok(String(this.result?.headers['content-type']).includes('application/json'));
});

Then('operation {string} is recorded once', function (this: ApiWorld, operation: string) {
  assert.equal(RequestManager.getInstance().getStats().byOperation[operation], 1);
});

Then('the board is returned as private', function (this: ApiWorld) {
  assert.equal(this.result?.status, 200);
  assert.equal(this.result?.body.errors, undefined);
  assert.equal(this.result?.body.data?.create_board.board_kind, 'private');
});

Then('the private board can be read by its ID', async function (this: ApiWorld) {
  assert.ok(this.boardId);
  const result = await this.boards.getById(this.boardId);
  assert.equal(result.body.errors, undefined);
  assert.equal(result.body.data?.boards[0].id, this.boardId);
  assert.equal(result.body.data?.boards[0].name, this.boardName);
  assert.equal(result.body.data?.boards[0].board_kind, 'private');
});
