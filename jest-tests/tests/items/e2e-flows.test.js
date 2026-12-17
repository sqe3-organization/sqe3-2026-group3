const { itemsApi } = require('../../main/api/items-api');
const { boardsApi } = require('../../main/api/boards-api');
const { groupsApi } = require('../../main/api/groups-api');
const { columnValuesApi } = require('../../main/api/column-values-api');
const testBoard = require('../../main/resources/data/test-board.json');
const { uniqueName, runStamp } = require('../../core/fake-data');
const { createContext } = require('../support/context');
const { useTestBoard, useTestGroups, useDelay } = require('../support/hooks');
const { expectCommon, expectOperationError } = require('../support/assertions');
const { softly } = require('../support/soft-assertions');
const { expectRejected } = require('../support/items-assertions');

const SETUP_TIMEOUT = 120000;
const text = (item, columnId) => item.column_values.find((column) => column.id === columnId)?.text;
const idsOf = (items) => items.map((item) => item.id);

function expectItemOk(res, operation) {
  expectCommon(res);
  expect(res.status).toBe(200);
  expect(res.data.errors).toBeUndefined();
  expect(res.data.data[operation].id).toMatch(/^\d+$/);
}

describe('TC-ITEMS-027: An item is duplicated with and without updates and a copy is moved to another group', () => {
  const ctx = createContext();
  const NAME = 'AT - ITEMS duplicate flow';
  const LABEL = 'Ready to copy';
  useTestBoard(ctx);
  useTestGroups(ctx);
  useDelay();

  test('Step 1: Create the item in the top group with a new status label and a text', async () => {
    const values = columnValuesApi.build({ status: LABEL, text: 'Original text' });
    const { res, item } = await itemsApi.createFull(ctx.boards.id, NAME, {
      values,
      groupId: ctx.groups.topId,
      createLabels: true
    });
    ctx.items = { id: item?.id, copies: [] };
    expectItemOk(res, 'create_item');
    expect({
      name: item.name,
      group: item.group.id,
      status: text(item, 'status'),
      text: text(item, 'text')
    }).toEqual({ name: NAME, group: ctx.groups.topId, status: LABEL, text: 'Original text' });
  });

  test('Step 2: Duplicate the item without its updates', async () => {
    const { res, item } = await itemsApi.duplicate(ctx.boards.id, ctx.items.id, {
      withUpdates: false
    });
    if (item) ctx.items.copies.push(item.id);
    expectItemOk(res, 'duplicate_item');
    expect(item.id).not.toBe(ctx.items.id);
    expect(item.name).toContain(NAME);
    expect({
      board: item.board.id,
      status: text(item, 'status'),
      text: text(item, 'text')
    }).toEqual({ board: ctx.boards.id, status: LABEL, text: 'Original text' });
  });

  test('Step 3: Duplicate the item with its updates', async () => {
    const { res, item } = await itemsApi.duplicate(ctx.boards.id, ctx.items.id, {
      withUpdates: true
    });
    if (item) ctx.items.copies.push(item.id);
    expectItemOk(res, 'duplicate_item');
    expect(ctx.items.copies).toHaveLength(2);
    expect(new Set([ctx.items.id, ...ctx.items.copies]).size).toBe(3);
  });

  test('Step 4: Move the first copy to the second group', async () => {
    const { res, item } = await itemsApi.moveToGroup(ctx.items.copies[0], ctx.groups.secondId);
    expectItemOk(res, 'move_item_to_group');
    expect(item.group.id).toBe(ctx.groups.secondId);
  });

  test('Step 5: Read the original and the copies (soft assertions)', async () => {
    const [firstId, secondId] = ctx.items.copies;
    const reads = await Promise.all(
      [ctx.items.id, firstId, secondId].map((id) => itemsApi.readFull(id))
    );
    reads.forEach(({ res }) => expectCommon(res));
    const [original, first, second] = reads.map(({ item }) => item);
    await softly((check) => {
      check('original stays in the top group', () =>
        expect(original.group.id).toBe(ctx.groups.topId)
      );
      check('first copy is in the second group', () =>
        expect(first.group.id).toBe(ctx.groups.secondId)
      );
      check('second copy is in the top group', () =>
        expect(second.group.id).toBe(ctx.groups.topId)
      );
      check('copies keep the status', () =>
        expect([text(first, 'status'), text(second, 'status')]).toEqual([LABEL, LABEL])
      );
      check('copies keep the text', () =>
        expect([text(first, 'text'), text(second, 'text')]).toEqual([
          'Original text',
          'Original text'
        ])
      );
      check('the three are active', () =>
        expect([original, first, second].map((item) => item.state)).toEqual([
          'active',
          'active',
          'active'
        ])
      );
      check('the three are on the test board', () =>
        expect(new Set([original, first, second].map((item) => item.board.id))).toEqual(
          new Set([ctx.boards.id])
        )
      );
      check('the url points to each item', () =>
        expect([original, first, second].every((item) => item.url.includes(item.id))).toBe(true)
      );
    });
  });

  test('Step 6: Delete the original and the copies', async () => {
    for (const id of [ctx.items.id, ...ctx.items.copies]) {
      const { res, item } = await itemsApi.deleteFull(id);
      expectItemOk(res, 'delete_item');
      expect(item.id).toBe(id);
    }
  });
});

describe('TC-ITEMS-028: Items created before and after another item are listed page by page and an archived item is filtered', () => {
  const ctx = createContext();
  useTestBoard(ctx);
  useTestGroups(ctx);
  useDelay();
  const all = () => [ctx.items.a, ctx.items.b, ctx.items.c];

  test('Step 1: Create item A in the top group', async () => {
    const { res, item } = await itemsApi.createFull(ctx.boards.id, 'AT - item A', {
      groupId: ctx.groups.topId,
      createLabels: false
    });
    ctx.items = { a: item?.id };
    expectItemOk(res, 'create_item');
  });

  test('Step 2: Create item B before A and item C after A', async () => {
    const before = await itemsApi.createFull(ctx.boards.id, 'AT - item B', {
      position: 'before_at',
      relativeTo: ctx.items.a
    });
    const after = await itemsApi.createFull(ctx.boards.id, 'AT - item C', {
      position: 'after_at',
      relativeTo: ctx.items.a
    });
    ctx.items.b = before.item?.id;
    ctx.items.c = after.item?.id;
    expectItemOk(before.res, 'create_item');
    expectItemOk(after.res, 'create_item');
    expect([before.item.group.id, after.item.group.id]).toEqual([
      ctx.groups.topId,
      ctx.groups.topId
    ]);
  });

  test('Step 3: Rename A and B, with and without create_labels_if_missing', async () => {
    const first = await itemsApi.renameFull(ctx.boards.id, ctx.items.a, 'AT - item A renamed', {
      createLabels: true
    });
    const second = await itemsApi.renameFull(ctx.boards.id, ctx.items.b, 'AT - item B renamed', {
      createLabels: false
    });
    expectItemOk(first.res, 'change_simple_column_value');
    expectItemOk(second.res, 'change_simple_column_value');
    expect([first.item.name, second.item.name]).toEqual([
      'AT - item A renamed',
      'AT - item B renamed'
    ]);
  });

  test('Step 4: List the three items newest first, two per page', async () => {
    const page1 = await itemsApi.list({ ids: all(), limit: 2, page: 1, newestFirst: true });
    const page2 = await itemsApi.list({ ids: all(), limit: 2, page: 2, newestFirst: true });
    expectCommon(page1.res);
    expectCommon(page2.res);
    expect(idsOf(page1.items)).toEqual([ctx.items.c, ctx.items.b]);
    expect(idsOf(page2.items)).toEqual([ctx.items.a]);
  });

  test('Step 5: Without newest_first the items come sorted by id', async () => {
    const { res, items } = await itemsApi.list({ ids: all(), newestFirst: false });
    expectCommon(res);
    expect(idsOf(items)).toEqual([...all()].sort((a, b) => Number(a) - Number(b)));
  });

  test('Step 6: Archive C, then exclude_nonactive hides it and the full list shows it archived', async () => {
    const { res, item } = await itemsApi.archiveFull(ctx.items.c);
    expectItemOk(res, 'archive_item');
    expect(item.state).toBe('archived');
    const active = await itemsApi.list({ ids: all(), excludeNonactive: true });
    const everything = await itemsApi.list({ ids: all(), excludeNonactive: false });
    expectCommon(active.res);
    expectCommon(everything.res);
    expect(idsOf(active.items).sort()).toEqual([ctx.items.a, ctx.items.b].sort());
    expect(everything.items.find((listed) => listed.id === ctx.items.c)?.state).toBe('archived');
  });
});

describe('TC-ITEMS-029: An item is moved to another board with its columns', () => {
  const ctx = createContext();
  const target = {};
  const VALUES = { status: 'Done', text: 'Moved text' };
  useTestBoard(ctx);
  useDelay();

  beforeAll(async () => {
    const { res, id } = await boardsApi.create(
      `${uniqueName('Items target board')} ${runStamp()}`,
      testBoard.kind
    );
    expect(res.data.errors).toBeUndefined();
    target.boardId = id;
    for (const column of testBoard.columns) {
      expect((await boardsApi.addColumn(id, column)).data.errors).toBeUndefined();
    }
    const group = await groupsApi.create(id, 'Moved items');
    expect(group.res.data.errors).toBeUndefined();
    target.groupId = group.id;
  }, SETUP_TIMEOUT);

  afterAll(async () => {
    if (target.boardId) await boardsApi.delete(target.boardId);
  }, SETUP_TIMEOUT);

  test('Step 1: Create the item with status and text', async () => {
    const { res, item } = await itemsApi.createFull(ctx.boards.id, 'AT - item to move', {
      values: columnValuesApi.build(VALUES)
    });
    ctx.items = { id: item?.id };
    expectItemOk(res, 'create_item');
  });

  test('Step 2: Clear the updates of the item', async () => {
    const { res, item } = await itemsApi.clearUpdates(ctx.items.id);
    expectItemOk(res, 'clear_item_updates');
    expect(item.updates).toEqual([]);
  });

  test('Step 3: Move the item to the other board mapping its columns', async () => {
    const columns = testBoard.columns.map((column) => ({ source: column.id, target: column.id }));
    const { res, item } = await itemsApi.moveToBoard(
      ctx.items.id,
      target.boardId,
      target.groupId,
      columns
    );
    expectItemOk(res, 'move_item_to_board');
    expect({ board: item.board.id, group: item.group.id }).toEqual({
      board: target.boardId,
      group: target.groupId
    });
  });

  test('Step 4: Read the moved item and the source board (soft assertions)', async () => {
    const { res, item } = await itemsApi.readFull(ctx.items.id);
    expectCommon(res);
    const left = await itemsApi.count(ctx.boards.id);
    await softly((check) => {
      check('board', () => expect(item.board.id).toBe(target.boardId));
      check('group', () => expect(item.group.id).toBe(target.groupId));
      check('status kept', () => expect(text(item, 'status')).toBe(VALUES.status));
      check('text kept', () => expect(text(item, 'text')).toBe(VALUES.text));
      check('state', () => expect(item.state).toBe('active'));
      check('source board is empty', () => expect(left).toBe(0));
    });
  });
});

describe('TC-ITEMS-030: Every item operation rejects an item that does not exist', () => {
  const ctx = createContext();
  useTestBoard(ctx);
  useTestGroups(ctx);
  useDelay();

  test('duplicate_item returns an error', async () => {
    expectOperationError((await itemsApi.duplicate(ctx.boards.id, '1')).res, 'duplicate_item');
  });

  test('move_item_to_group returns an error', async () => {
    expectOperationError(
      (await itemsApi.moveToGroup('1', ctx.groups.secondId)).res,
      'move_item_to_group'
    );
  });

  test('move_item_to_board returns an error', async () => {
    expectOperationError(
      (await itemsApi.moveToBoard('1', ctx.boards.id, ctx.groups.topId)).res,
      'move_item_to_board'
    );
  });

  test('clear_item_updates returns an error', async () => {
    expectOperationError((await itemsApi.clearUpdates('1')).res, 'clear_item_updates');
  });

  test('archive_item returns an error', async () => {
    expectOperationError((await itemsApi.archiveFull('1')).res, 'archive_item');
  });

  test('items with an invalid token is rejected', async () => {
    expectRejected((await itemsApi.list({ ids: ['1'], token: 'invalid_token_123' })).res, {
      code: 'NOT_AUTHENTICATED'
    });
  });
});
