const schemas = require('../../../main/resources/schemas');
const { validateSchema } = require('../../../core/schema-validator');

const errorsOf = (name, body) => validateSchema(schemas[name], body);
const budgetError = { errors: [{ message: 'Complexity budget exhausted', extensions: { code: 'COMPLEXITY_BUDGET_EXHAUSTED' } }] };

describe('Items JSON schemas', () => {
  test('createItemOk accepts the new item and rejects an id that is not a number', () => {
    expect(errorsOf('createItemOk', { data: { create_item: { id: '123', name: 'AT - item' } } })).toEqual([]);
    expect(errorsOf('createItemOk', { data: { create_item: { id: 'abc', name: 'AT - item' } } })).not.toEqual([]);
    expect(errorsOf('createItemOk', budgetError)).not.toEqual([]);
  });

  test('renameItemOk accepts the id and the new name and nothing more', () => {
    expect(errorsOf('renameItemOk', { data: { change_simple_column_value: { id: '123', name: 'AT - renamed' } } })).toEqual([]);
    expect(errorsOf('renameItemOk', { data: { change_simple_column_value: { id: '123', name: '' } } })).not.toEqual([]);
    expect(errorsOf('renameItemOk', { data: { change_simple_column_value: { id: '123', name: 'AT - renamed', extra: true } } })).not.toEqual([]);
    expect(errorsOf('renameItemOk', { data: { change_simple_column_value: { id: '123', name: 'AT - renamed' } }, ...budgetError })).not.toEqual([]);
  });

  test('deleteItemOk accepts the deleted id and rejects a missing id', () => {
    expect(errorsOf('deleteItemOk', { data: { delete_item: { id: '123' } } })).toEqual([]);
    expect(errorsOf('deleteItemOk', { data: { delete_item: {} } })).not.toEqual([]);
    expect(errorsOf('deleteItemOk', { data: { delete_item: null } })).not.toEqual([]);
  });

  test('archiveItemOk needs the id and a known state', () => {
    expect(errorsOf('archiveItemOk', { data: { archive_item: { id: '123', state: 'archived' } } })).toEqual([]);
    expect(errorsOf('archiveItemOk', { data: { archive_item: { id: '123', state: 'paused' } } })).not.toEqual([]);
    expect(errorsOf('archiveItemOk', { data: { archive_item: { id: '123' } } })).not.toEqual([]);
  });

  test('itemsList accepts an empty list and items with id, name and state', () => {
    expect(errorsOf('itemsList', { data: { items: [] } })).toEqual([]);
    expect(errorsOf('itemsList', { data: { items: [{ id: '1', name: 'AT - item', state: 'deleted' }] } })).toEqual([]);
    expect(errorsOf('itemsList', { data: { items: [{ name: 'no id' }] } })).not.toEqual([]);
    expect(errorsOf('itemsList', { data: {} })).not.toEqual([]);
  });

  test('itemDetails needs the board, the group and the column values', () => {
    const item = { id: '1', name: 'AT - item', state: 'active', board: { id: '5' }, group: { id: 'topics', title: 'Group' }, column_values: [] };
    expect(errorsOf('itemDetails', item)).toEqual([]);
    expect(errorsOf('itemDetails', { ...item, group: { id: 'topics' } })).not.toEqual([]);
  });
});
