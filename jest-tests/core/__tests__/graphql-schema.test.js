// JSON schemas built from a GraphQL schema and the query that was sent (Lab 6, schema verification).
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { GraphqlSchema } = require('../graphql-schema');
const { validateSchema } = require('../schema-validator');

const SDL = `
  scalar JSON
  enum State { active archived deleted }
  interface Value { id: ID! text: String value: JSON }
  type TextValue implements Value { id: ID! text: String value: JSON }
  type Item { id: ID! name: String! state: State count: Int score: Float done: Boolean values: [Value!]! parent: Item }
  type Query { items(ids: [ID!], newest: Boolean, state: State): [Item] me: Item! }
  type Mutation { change(board: ID!, item: ID, values: JSON!, create: Boolean): Item }
`;
const CHANGE =
  'mutation ($b: ID!, $v: JSON!, $c: Boolean) { change(board: $b, values: $v, create: $c) { id name } }';
const ITEMS =
  'query { items(ids: [1], newest: true, state: active) { id state count score done values { id text value } parent { id } } }';

describe('GraphqlSchema', () => {
  const schema = new GraphqlSchema(SDL, { scalars: { JSON: { type: 'string' } } });
  const check = (query, body) => validateSchema(schema.responseSchema(query), body);

  test('a response with the fields and types of the query is valid', () => {
    expect(check(CHANGE, { data: { change: { id: '1', name: 'Item' } }, account_id: 1 })).toEqual(
      []
    );
  });

  test('a field that the query did not ask for is not valid', () => {
    expect(check(CHANGE, { data: { change: { id: '1', name: 'Item', extra: true } } })).toContain(
      '/data/change must NOT have additional properties'
    );
  });

  test('a wrong type or a missing non null field is not valid', () => {
    expect(check(CHANGE, { data: { change: { id: 1 } } }).join()).toMatch(
      /must be string|required property 'name'/
    );
  });

  test('a nullable field can be null and an error response only needs errors', () => {
    expect(check(CHANGE, { data: { change: null } })).toEqual([]);
    expect(
      check(CHANGE, {
        errors: [{ message: 'bad', extensions: { code: 'X' } }],
        data: { change: null }
      })
    ).toEqual([]);
    expect(check(CHANGE, { errors: [] }).length).toBeGreaterThan(0);
  });

  test('lists, enums, scalars, interfaces and nested objects follow the schema', () => {
    const item = {
      id: '1',
      state: 'active',
      count: 2,
      score: 1.5,
      done: false,
      values: [{ id: 'text', text: null, value: '"a"' }],
      parent: null
    };
    expect(check(ITEMS, { data: { items: [item, null] } })).toEqual([]);
    expect(check(ITEMS, { data: { items: [{ ...item, state: 'paused' }] } }).join()).toContain(
      'must be equal to one of the allowed values'
    );
    expect(check(ITEMS, { data: { items: [{ ...item, count: 1.5 }] } }).join()).toContain(
      'must be integer'
    );
  });

  test('the schema of a query is built once', () => {
    expect(schema.responseSchema(CHANGE)).toBe(schema.responseSchema(CHANGE));
  });

  test('the query is validated against the schema', () => {
    expect(schema.validateQuery(CHANGE)).toEqual([]);
    expect(schema.validateQuery('mutation { change(board: 1) { id } }')[0]).toContain(
      '"values" of type "JSON!" is required'
    );
    expect(schema.validateQuery('query { nope { id } }')[0]).toContain('Cannot query field "nope"');
    expect(schema.validateQuery('this is not graphql')[0]).toContain('Syntax Error');
  });

  test('describe gives the operation, the arguments with a value and the fields', () => {
    expect(schema.describe(CHANGE, { b: '1', v: '{}', c: false })).toEqual([
      {
        kind: 'mutation',
        operation: 'change',
        returnType: 'Item',
        args: { board: '1', values: '{}', create: false },
        fields: ['id', 'name']
      }
    ]);
    expect(schema.describe(ITEMS)[0].args).toEqual({ ids: [1], newest: true, state: 'active' });
    expect(schema.describe('query { me { id } nope { id } }')).toHaveLength(1);
  });

  test('operationInfo gives the arguments, the values to try and the fields of the returned type', () => {
    const info = schema.operationInfo('query', 'items');
    expect(info.returnType).toBe('Item');
    expect(info.args).toEqual([
      { name: 'ids', required: false, values: null },
      { name: 'newest', required: false, values: [true, false] },
      { name: 'state', required: false, values: ['active', 'archived', 'deleted'] }
    ]);
    expect(info.fields).toContain('parent');
    expect(schema.operationInfo('mutation', 'change').args[0].required).toBe(true);
    expect(schema.operationInfo('query', 'nope')).toBeNull();
  });

  test('the schema can be read from a file and unknown scalars accept any value', () => {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sdl-')), 'schema.graphql');
    fs.writeFileSync(file, SDL);
    const fromFile = GraphqlSchema.fromFile(file);
    const query = 'query { me { values { value } } }';
    expect(
      validateSchema(fromFile.responseSchema(query), {
        data: { me: { values: [{ value: { a: 1 } }] } }
      })
    ).toEqual([]);
  });
});
