import { strict as assert } from 'node:assert';
import { After, Before, Given, Then, When, setWorldConstructor, World } from '@cucumber/cucumber';
import { RequestManager } from '../../src/core/RequestManager';
import { AuthRole, GqlResult } from '../../src/core/types';
import { BoardService } from '../../src/services/BoardService';
import { testName } from '../../src/utils/names';
import { config } from '../../src/config';
import { BoardTracker } from '../../src/helpers/BoardTracker';
import { loadBoardCases } from '../../src/data/datasetLoader';
import { validateBoard } from '../../src/schemas/validate';
import { Logger } from '../../src/logger/Logger';
import { BoardCreateCase } from '../../src/data/types';

class ApiWorld extends World {
  readonly boards = new BoardService();
  readonly tracker = new BoardTracker();
  result?: GqlResult;
  results: GqlResult[] = [];
  boardId?: string;
  boardName?: string;
  authRole: AuthRole = 'valid';
  loggerActive = false;
}

setWorldConstructor(ApiWorld);

Before(function (this: ApiWorld) {
  RequestManager.resetInstance();
  this.result = undefined;
  this.results = [];
  this.boardId = undefined;
  this.boardName = undefined;
  this.authRole = 'valid';
});

After(async function (this: ApiWorld) {
  if (this.boardId) await this.boards.delete(this.boardId);
  await this.tracker.cleanup();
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

Given('the authentication token is valid', function (this: ApiWorld) {
  assert.ok(process.env.API_TOKEN);
  this.authRole = 'valid';
});

Given('the test environment is configured', function (this: ApiWorld) {
  assert.equal(config.envName, 'mock');
  assert.equal(config.apiToken, 'mock-token');
});

Given('the RequestManager is initialized as a Singleton', function (this: ApiWorld) {
  assert.equal(RequestManager.getInstance(), RequestManager.getInstance());
});

Given('the CAP_PRIVATE_BOARDS capability is enabled', function (this: ApiWorld) {
  assert.equal(config.capabilities.privateBoards, true);
});

Given('the automation framework is configured', function (this: ApiWorld) {
  assert.ok(config.baseUrl);
  assert.ok(this.boards);
});

Given('the logger is active with team conventions', function (this: ApiWorld) {
  this.loggerActive = true;
  Logger.for('BDD').info('BDD logger activo');
});

Given('reports will be generated at the end', function (this: ApiWorld) {
  assert.ok(this.loggerActive);
});

Given('a board created as a precondition', async function (this: ApiWorld) {
  this.boardName = testName('BDD precondition');
  this.result = await this.boards.create({ name: this.boardName, kind: 'public' });
  this.boardId = this.tracker.track(this.result);
  assert.ok(this.boardId);
});

Given('a previously created board', async function (this: ApiWorld) {
  this.boardName = testName('BDD previously created');
  this.result = await this.boards.create({ name: this.boardName, kind: 'public' });
  this.boardId = this.tracker.track(this.result);
  assert.ok(this.boardId);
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

When(
  'the create_board mutation is sent with name {string}',
  async function (this: ApiWorld, name: string) {
    this.boardName = name;
    this.result = await this.boards.create({ name, kind: 'public' });
    this.boardId = this.tracker.track(this.result);
  }
);

When('a board is created with kind {string}', async function (this: ApiWorld, kind: string) {
  this.boardName = testName(`BDD ${kind}`);
  this.result = await this.boards.create({ name: this.boardName, kind });
  this.boardId = this.tracker.track(this.result);
});

When(
  'a board is created using the dataset {string}',
  async function (this: ApiWorld, fileName: string) {
    const cases = loadBoardCases(fileName);
    this.results = [];
    for (const item of cases) {
      const result = await this.boards.create({ name: item.name, kind: item.kind });
      this.results.push(result);
      const id = this.tracker.track(result);
      if (id) this.boardId ??= id;
    }
  }
);

When('boards are requested with a limit', async function (this: ApiWorld) {
  this.result = await this.boards.list(10);
});

When('update_board is sent with a new name', async function (this: ApiWorld) {
  assert.ok(this.boardId);
  this.boardName = testName('BDD updated');
  this.result = await this.boards.rename(this.boardId, this.boardName);
});

When('an existing board is queried by id', async function (this: ApiWorld) {
  this.boardName = testName('BDD schema');
  const created = await this.boards.create({ name: this.boardName, kind: 'public' });
  this.boardId = this.tracker.track(created);
  assert.ok(this.boardId);
  this.result = await this.boards.getById(this.boardId);
});

When('the board name is updated', async function (this: ApiWorld) {
  assert.ok(this.boardId);
  this.boardName = testName('BDD rename');
  this.result = await this.boards.rename(this.boardId, this.boardName);
});

When('the full board lifecycle flow is executed', async function (this: ApiWorld) {
  const createdName = testName('BDD lifecycle');
  const created = await this.boards.create({ name: createdName, kind: 'public' });
  this.results.push(created);
  this.boardId = this.tracker.track(created);
  assert.ok(this.boardId);

  const renamed = await this.boards.rename(this.boardId, testName('BDD lifecycle renamed'));
  this.results.push(renamed);
  const archived = await this.boards.archive(this.boardId);
  this.results.push(archived);
  const deleted = await this.boards.delete(this.boardId);
  this.results.push(deleted);
  this.result = deleted;
  this.boardId = undefined;
});

When('invalid tokens or malformed data are sent', async function (this: ApiWorld) {
  this.results = [
    await this.boards.me('invalid'),
    await this.boards.create({ name: '', kind: 'invalid-kind' })
  ];
  this.result = this.results[0];
});

When('the current user information is queried', async function (this: ApiWorld) {
  this.result = await this.boards.me();
});

When('the workspace boards are listed', async function (this: ApiWorld) {
  this.result = await this.boards.list(10);
});

When('a board is created with a unique automation name', async function (this: ApiWorld) {
  this.boardName = testName('BDD smoke');
  this.result = await this.boards.create({ name: this.boardName, kind: 'public' });
  this.boardId = this.tracker.track(this.result);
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

Then('the HTTP response is {int}', function (this: ApiWorld, status: number) {
  assert.equal(this.result?.status, status);
});

Then('the board is created with kind {string}', function (this: ApiWorld, kind: string) {
  assert.equal(this.result?.status, 200);
  assert.equal(this.result?.body.errors, undefined);
  assert.equal(this.result?.body.data?.create_board?.board_kind, kind);
});

Then('it is registered in the BoardTracker for cleanup', function (this: ApiWorld) {
  assert.ok(this.boardId);
  assert.ok(this.tracker.pending > 0);
});

Then(
  'the HTTP response is {int} or a controlled permissions error is received',
  function (this: ApiWorld, status: number) {
    assert.ok(
      this.result?.status === status ||
        (this.result?.status === 200 &&
          Array.isArray(this.result.body.errors) &&
          this.result.body.errors.length > 0)
    );
  }
);

Then('each case produces a valid board or an expected error', function (this: ApiWorld) {
  const cases = loadBoardCases('boards.create.names.json');
  assert.equal(this.results.length, cases.length);
  cases.forEach((item: BoardCreateCase, index: number) => {
    const result = this.results[index];
    assert.ok(result.status === 200);
    if (item.expected === 'success') {
      assert.ok(result.body.data?.create_board);
    } else if (item.expected === 'rejected') {
      assert.ok(result.body.errors && result.body.errors.length > 0);
      if (item.errorCode) {
        assert.equal(result.body.errors?.[0].extensions?.code, item.errorCode);
      }
    } else {
      assert.ok(
        result.body.data?.create_board ||
          (Array.isArray(result.body.errors) && result.body.errors.length > 0)
      );
    }
  });
});

Then('an array of boards is returned', function (this: ApiWorld) {
  assert.equal(this.result?.status, 200);
  assert.ok(Array.isArray(this.result?.body.data?.boards));
});

Then('each board has an id and a name', function (this: ApiWorld) {
  for (const board of this.result?.body.data?.boards ?? []) {
    assert.ok(typeof board.id === 'string');
    assert.ok(typeof board.name === 'string');
  }
});

Then('the name is updated', function (this: ApiWorld) {
  assert.equal(this.result?.status, 200);
  assert.equal(this.result?.body.errors, undefined);
});

Then('it can be verified with a subsequent query', async function (this: ApiWorld) {
  assert.ok(this.boardId);
  const result = await this.boards.getById(this.boardId);
  assert.equal(result.body.data?.boards[0].name, this.boardName);
});

Then('the JSON schema is validated with Ajv', function (this: ApiWorld) {
  const board = this.result?.body.data?.boards[0];
  assert.ok(board);
  assert.equal(validateBoard(board), true, JSON.stringify(validateBoard.errors));
});

Then('response times are recorded', function (this: ApiWorld) {
  assert.ok(typeof this.result?.ms === 'number' && this.result.ms >= 0);
});

Then('the change is reflected in the subsequent query', async function (this: ApiWorld) {
  assert.ok(this.boardId);
  const result = await this.boards.getById(this.boardId);
  assert.equal(result.body.data?.boards[0].name, this.boardName);
});

Then('an operation log is generated', function (this: ApiWorld) {
  assert.ok(RequestManager.getInstance().getStats().byOperation.update_board >= 1);
});

Then('all operations respond 200 or a controlled error', function (this: ApiWorld) {
  assert.ok(this.results.length >= 3);
  for (const result of this.results) {
    assert.ok(
      result.status === 200 &&
        (result.body.data !== null ||
          (Array.isArray(result.body.errors) && result.body.errors.length > 0))
    );
  }
});

Then('the board is cleaned up at the end', function (this: ApiWorld) {
  assert.ok(this.results.some((result) => result.body.data?.delete_board?.id));
});

Then('the RequestManager statistics are updated', function (this: ApiWorld) {
  const stats = RequestManager.getInstance().getStats();
  assert.ok(stats.total >= this.results.length);
});

Then('the expected GraphQL or HTTP errors are received', function (this: ApiWorld) {
  assert.equal(this.results[0].status, 401);
  assert.ok(Array.isArray(this.results[0].body.errors));
  assert.equal(this.results[1].status, 200);
  assert.ok(Array.isArray(this.results[1].body.errors));
  assert.match(this.results[1].body.errors[0].message, /BoardKind/);
  assert.equal(this.results[1].body.data, undefined);
});

Then('they are recorded in the log report', function (this: ApiWorld) {
  Logger.for('BDD').warn('casos negativos registrados');
  assert.ok(this.results.every((result) => result.status >= 200));
});

Then('the body contains the user id', function (this: ApiWorld) {
  assert.ok(typeof this.result?.body.data?.me?.id === 'string');
});

Then('there are no GraphQL errors', function (this: ApiWorld) {
  assert.equal(this.result?.body.errors, undefined);
});

Then('at least one board or a valid empty list is returned', function (this: ApiWorld) {
  assert.ok(Array.isArray(this.result?.body.data?.boards));
});

Then('the response schema is valid', function (this: ApiWorld) {
  for (const board of this.result?.body.data?.boards ?? []) {
    assert.equal(validateBoard(board), true, JSON.stringify(validateBoard.errors));
  }
});

Then('the id of the created board is returned', function (this: ApiWorld) {
  assert.ok(this.boardId);
});

Then('the board can be deleted during cleanup', function (this: ApiWorld) {
  assert.ok(this.boardId);
  assert.ok(this.tracker.pending > 0);
});
