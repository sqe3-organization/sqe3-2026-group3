const { itemsApi } = require('../../main/api/items-api');
const { createContext } = require('../support/context');
const { useTestBoard, useTestItem, useDelay } = require('../support/hooks');
const { expectCreated, expectItem } = require('../support/items-assertions');
const { nameLimitRows, createWithName, renameTo } = require('../support/items-steps');
const { eachRow } = require('../support/data-driven');

const SPECIAL_NAME = 'Ñandú QA #1 <test> & "quotes"';
const ctx = createContext();

describe('Items - Boundary', () => {
  useTestBoard(ctx);

  describe('create_item', () => {
    useDelay();

    test.failing(
      'TC-ITEMS-006: Item name with special characters is saved the same [BUG-ITEMS-01]',
      async () => {
        const { res, id } = await itemsApi.create(ctx.boards.id, SPECIAL_NAME);
        expectCreated(res, SPECIAL_NAME);
        await expectItem(id, { name: SPECIAL_NAME });
      }
    );

    eachRow(nameLimitRows('create', 'Boundary'), '$id: $title', createWithName(ctx));
  });

  describe('change_simple_column_value', () => {
    useTestItem(ctx);

    eachRow(nameLimitRows('rename', 'Boundary'), '$id: $title', renameTo(ctx));
  });
});
