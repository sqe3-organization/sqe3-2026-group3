// End to end flows of column values (Lab 6). Each flow uses several operations of the API in the order
// a real user would: create the item with values, search it by its values, change one column, read it again...
// They cover the operations that the Lab 1-5 tests did not use (see tests/api-coverage-model.json).
// The steps of one flow share the items, so they run in order inside one describe.
const { columnValuesApi } = require('../../main/api/column-values-api');
const { itemsApi } = require('../../main/api/items-api');
const { boardsApi } = require('../../main/api/boards-api');
const { groupsApi } = require('../../main/api/groups-api');
const { usersApi } = require('../../main/api/users-api');
const { createContext } = require('../support/context');
const { useTestBoard, useDelay } = require('../support/hooks');
const {
  expectCommon,
  expectChanged,
  expectItem,
  expectOperationError
} = require('../support/assertions');
const { softly } = require('../support/soft-assertions');

const ids = (items) => items.map((item) => item.id).sort();

describe('TC-COLVAL-021: Item created with values is found by them and every column API keeps it in sync', () => {
  const ctx = createContext();
  const NEW_LABEL = 'Ready for QA';
  useTestBoard(ctx);
  useDelay();

  test('Step 1: Create the item with status (new label), date and text', async () => {
    const values = columnValuesApi.build({
      status: NEW_LABEL,
      date: '2026-12-01',
      text: 'Created with values'
    });
    const { res, id } = await columnValuesApi.createItem(
      ctx.boards.id,
      'AT - COLVAL E2E flow',
      values,
      { createLabels: true }
    );
    ctx.items = { id };
    expectCommon(res);
    expect(res.data.errors).toBeUndefined();
    const created = res.data.data.create_item;
    expect(Object.fromEntries(created.column_values.map((c) => [c.id, c.text]))).toEqual({
      status: NEW_LABEL,
      date4: '2026-12-01',
      text: 'Created with values'
    });
    expect(Object.values(await boardsApi.statusLabels(ctx.boards.id))).toContain(NEW_LABEL);
  });

  test('Step 2: Search the item by its status', async () => {
    const res = await columnValuesApi.findByValues(ctx.boards.id, [
      { column_id: 'status', column_values: [NEW_LABEL] }
    ]);
    expectCommon(res);
    expect(ids(res.data.data.items_page_by_column_values.items)).toEqual([ctx.items.id]);
  });

  test('Step 3: Change only the date with change_column_value (JSON value)', async () => {
    const res = await columnValuesApi.changeOne(ctx.boards.id, ctx.items.id, 'date4', {
      date: '2026-12-24'
    });
    expectChanged(res, ctx.items.id, 'change_column_value');
    await expectItem(ctx.items.id, {
      status: NEW_LABEL,
      date: '2026-12-24',
      text: 'Created with values'
    });
  });

  test('Step 4: Change text and status with change_simple_column_value (plain strings)', async () => {
    expectChanged(
      await columnValuesApi.changeSimple(ctx.boards.id, ctx.items.id, 'text', 'Simple text'),
      ctx.items.id,
      'change_simple_column_value'
    );
    expectChanged(
      await columnValuesApi.changeSimple(ctx.boards.id, ctx.items.id, 'status', 'Done'),
      ctx.items.id,
      'change_simple_column_value'
    );
    await expectItem(ctx.items.id, { status: 'Done', date: '2026-12-24', text: 'Simple text' });
  });

  test('Step 5: Read the whole item (soft assertions: all the fields are checked, all the errors are reported)', async () => {
    const me = (await usersApi.me()).data.data.me;
    const res = await columnValuesApi.readItem(ctx.items.id);
    expectCommon(res); // includes the schema of the response
    const [item] = res.data.data.items;
    const columns = Object.fromEntries(item.column_values.map((c) => [c.id, c]));
    await softly((check) => {
      check('name', () => expect(item.name).toBe('AT - COLVAL E2E flow'));
      check('state', () => expect(item.state).toBe('active'));
      check('board', () => expect(item.board.id).toBe(ctx.boards.id));
      check('group', () => expect(item.group.id).toBeTruthy());
      check('creator', () => expect(item.creator_id).toBe(me.id));
      check('subscribers', () => expect(item.subscribers.map((u) => u.id)).toContain(me.id));
      check('url', () => expect(item.url).toContain(ctx.items.id));
      check('dates', () =>
        expect(Date.parse(item.updated_at)).toBeGreaterThanOrEqual(Date.parse(item.created_at))
      );
      check('no parent', () => expect(item.parent_item).toBeNull());
      check('no subitems, updates or assets', () => {
        expect([item.subitems, item.updates, item.assets].map((list) => list?.length ?? 0)).toEqual(
          [0, 0, 0]
        );
      });
      check('status column', () =>
        expect(columns.status).toMatchObject({ type: 'status', text: 'Done' })
      );
      check('date column', () =>
        expect(JSON.parse(columns.date4.value)).toMatchObject({ date: '2026-12-24' })
      );
      check('text column', () =>
        expect(columns.text).toMatchObject({ type: 'text', text: 'Simple text' })
      );
    });
  });

  test('Step 6: Search by two columns at the same time', async () => {
    const res = await columnValuesApi.findByValues(ctx.boards.id, [
      { column_id: 'status', column_values: ['Done'] },
      { column_id: 'text', column_values: ['Simple text'] }
    ]);
    expectCommon(res);
    expect(ids(res.data.data.items_page_by_column_values.items)).toEqual([ctx.items.id]);
  });

  test('Step 7: Clear the columns and the search does not find the item anymore', async () => {
    const clear = columnValuesApi.build({ status: null, date: null, text: null });
    expectChanged(await columnValuesApi.change(ctx.boards.id, ctx.items.id, clear), ctx.items.id);
    const res = await columnValuesApi.findByValues(ctx.boards.id, [
      { column_id: 'status', column_values: ['Done'] }
    ]);
    expectCommon(res);
    expect(res.data.data.items_page_by_column_values.items).toEqual([]);
  });

  test('Step 8: Delete the item and it is not active anymore', async () => {
    expectCommon(await itemsApi.delete(ctx.items.id));
    const res = await columnValuesApi.readItem(ctx.items.id, { excludeNonactive: true });
    expectCommon(res);
    expect(res.data.data.items).toEqual([]);
  });
});

describe('TC-COLVAL-022: Several items on the board, search by value page by page', () => {
  const ctx = createContext();
  useTestBoard(ctx);
  useDelay();

  test('Step 1: Create three items in the top group, in a given position', async () => {
    const { topId } = await groupsApi.list(ctx.boards.id);
    ctx.groups = { topId };
    const create = async (name, status, position) => {
      const options = { groupId: topId, ...position };
      const { res, id } = await columnValuesApi.createItem(
        ctx.boards.id,
        name,
        columnValuesApi.build({ status }),
        options
      );
      expectCommon(res);
      expect(res.data.errors).toBeUndefined();
      expect(res.data.data.create_item.group.id).toBe(topId);
      return id;
    };
    const a = await create('AT - item A', 'Done');
    const b = await create('AT - item B', 'Done', { position: 'before_at', relativeTo: a });
    const c = await create('AT - item C', 'Stuck', { position: 'after_at', relativeTo: a });
    ctx.columnValues = { a, b, c };
  });

  test('Step 2: Search status Done with limit 1 and follow the cursor to the next page', async () => {
    const first = await columnValuesApi.findByValues(
      ctx.boards.id,
      [{ column_id: 'status', column_values: ['Done'] }],
      { limit: 1 }
    );
    expectCommon(first);
    const page1 = first.data.data.items_page_by_column_values;
    expect(page1.items).toHaveLength(1);
    expect(page1.cursor).toBeTruthy();

    const next = await columnValuesApi.findByValues(ctx.boards.id, null, {
      limit: 1,
      cursor: page1.cursor
    });
    expectCommon(next);
    const page2 = next.data.data.items_page_by_column_values;
    expect(ids([...page1.items, ...page2.items])).toEqual(
      [ctx.columnValues.a, ctx.columnValues.b].sort()
    );
  });

  test('Step 3: Read the three items, newest first', async () => {
    const { a, b, c } = ctx.columnValues;
    const res = await columnValuesApi.readItem([a, b, c], { newestFirst: true, limit: 3, page: 1 });
    expectCommon(res);
    expect(res.data.data.items.map((item) => item.id)).toEqual([c, b, a]);
  });

  test('Step 4: Change item C to Done and the search returns the three items', async () => {
    const done = columnValuesApi.build({ status: 'Done' });
    expectChanged(
      await columnValuesApi.change(ctx.boards.id, ctx.columnValues.c, done),
      ctx.columnValues.c
    );
    const res = await columnValuesApi.findByValues(ctx.boards.id, [
      { column_id: 'status', column_values: ['Done'] }
    ]);
    expectCommon(res);
    expect(ids(res.data.data.items_page_by_column_values.items)).toEqual(
      Object.values(ctx.columnValues).sort()
    );
  });
});

describe('TC-COLVAL-023: Wrong requests to every column API are rejected and the item does not change', () => {
  const ctx = createContext();
  const INITIAL = { status: 'Working on it', date: '2026-11-01', text: 'Initial text' };
  useTestBoard(ctx);
  useDelay();

  test('Step 1: Create the item with the initial values', async () => {
    const { res, id } = await columnValuesApi.createItem(
      ctx.boards.id,
      'AT - COLVAL E2E errors',
      columnValuesApi.build(INITIAL),
      { createLabels: false }
    );
    ctx.items = { id };
    expectCommon(res);
    expect(res.data.errors).toBeUndefined();
  });

  test('Step 2: create_item with a status label that does not exist (create_labels_if_missing false)', async () => {
    const values = columnValuesApi.build({ status: 'Label that does not exist' });
    const { res } = await columnValuesApi.createItem(ctx.boards.id, 'AT - never created', values, {
      createLabels: false
    });
    expectOperationError(res, 'create_item', { code: 'ColumnValueException' });
  });

  test('Step 3: change_column_value on a column that does not exist', async () => {
    const res = await columnValuesApi.changeOne(ctx.boards.id, ctx.items.id, 'no_column', {
      text: 'x'
    });
    expectOperationError(res, 'change_column_value', { code: 'InvalidColumnIdException' });
  });

  test('Step 4: change_simple_column_value with a label that does not exist', async () => {
    const res = await columnValuesApi.changeSimple(
      ctx.boards.id,
      ctx.items.id,
      'status',
      'Label that does not exist',
      { createLabels: false }
    );
    expectOperationError(res, 'change_simple_column_value', { code: 'ColumnValueException' });
  });

  test('Step 5: items_page_by_column_values on a column that does not exist', async () => {
    const res = await columnValuesApi.findByValues(ctx.boards.id, [
      { column_id: 'no_column', column_values: ['x'] }
    ]);
    expectOperationError(res, 'items_page_by_column_values');
  });

  test('Step 6: The item still has the initial values', async () => {
    await expectItem(ctx.items.id, INITIAL);
  });
});
