// Builds JSON schemas from a GraphQL schema (SDL) and the query that was sent.
// The response of GraphQL depends on the query, so the expected schema is made for each query:
// the fields of the selection, their types and which ones can be null.
// It does not know monday.com: the SDL and the custom scalars come from the business layer.
const fs = require('node:fs');
const {
  buildSchema,
  parse,
  validate,
  getNamedType,
  isNonNullType,
  isListType,
  isEnumType,
  isScalarType,
  isLeafType,
  Kind,
  valueFromASTUntyped
} = require('graphql');

const BASIC_SCALARS = {
  ID: { type: 'string' },
  String: { type: 'string' },
  Int: { type: 'integer' },
  Float: { type: 'number' },
  Boolean: { type: 'boolean' }
};

// errors of a GraphQL response (spec section 7.1.2)
const ERRORS_SCHEMA = {
  type: 'array',
  minItems: 1,
  items: {
    type: 'object',
    required: ['message'],
    properties: {
      message: { type: 'string' },
      locations: { type: 'array' },
      path: { type: 'array' },
      extensions: { type: 'object' }
    }
  }
};

const nullable = (schema) => ({ anyOf: [schema, { type: 'null' }] });

class GraphqlSchema {
  // scalars: JSON schema of the custom scalars, for example { JSON: { type: 'string' } }
  constructor(sdl, { scalars = {} } = {}) {
    this.schema = buildSchema(sdl, { assumeValidSDL: true });
    this.scalars = { ...BASIC_SCALARS, ...scalars };
    this.cache = new Map();
  }

  static fromFile(file, options) {
    return new GraphqlSchema(fs.readFileSync(file, 'utf8'), options);
  }

  // errors of the query against the schema (a field or an argument that does not exist...)
  validateQuery(query) {
    return this.#analyze(query).queryErrors;
  }

  // JSON schema of the whole response: { data } when it works or { errors } when it fails
  responseSchema(query) {
    return this.#analyze(query).responseSchema;
  }

  // what the query uses, for the API coverage: operation, arguments and fields
  describe(query, variables = {}) {
    const { operations } = this.#analyze(query);
    return operations.map((op) => {
      const args = {};
      for (const arg of op.node.arguments) {
        const value =
          arg.value.kind === Kind.VARIABLE
            ? variables[arg.value.name.value]
            : valueFromASTUntyped(arg.value);
        if (value !== undefined && value !== null) args[arg.name.value] = value;
      }
      return {
        kind: op.kind,
        operation: op.name,
        returnType: op.returnType,
        args,
        fields: op.fields
      };
    });
  }

  // fields and arguments of an operation in the schema (the universe of the coverage)
  operationInfo(kind, name) {
    const root = kind === 'mutation' ? this.schema.getMutationType() : this.schema.getQueryType();
    const field = root?.getFields()[name];
    if (!field) return null;
    const type = getNamedType(field.type);
    return {
      returnType: type.name,
      args: field.args.map((arg) => ({
        name: arg.name,
        required: isNonNullType(arg.type),
        values: this.#argValues(arg.type)
      })),
      fields: isLeafType(type) ? [] : Object.keys(type.getFields())
    };
  }

  // values to try for an argument: true/false or the values of the enum. Null for free values
  #argValues(type) {
    const named = getNamedType(type);
    if (named.name === 'Boolean') return [true, false];
    if (isEnumType(named)) return named.getValues().map((v) => v.name);
    return null;
  }

  #analyze(query) {
    if (this.cache.has(query)) return this.cache.get(query);
    let result;
    try {
      const document = parse(query);
      const queryErrors = validate(this.schema, document).map((e) => e.message);
      const operation = document.definitions.find((d) => d.kind === Kind.OPERATION_DEFINITION);
      const root =
        operation.operation === 'mutation'
          ? this.schema.getMutationType()
          : this.schema.getQueryType();
      const operations = [];
      const dataSchema = {
        type: 'object',
        additionalProperties: false,
        required: [],
        properties: {}
      };
      for (const node of operation.selectionSet.selections.filter((s) => s.kind === Kind.FIELD)) {
        const field = root.getFields()[node.name.value];
        const key = node.alias?.value ?? node.name.value;
        if (!field) continue;
        dataSchema.properties[key] = this.#typeSchema(field.type, node);
        if (isNonNullType(field.type)) dataSchema.required.push(key);
        operations.push({
          kind: operation.operation,
          name: node.name.value,
          node,
          returnType: getNamedType(field.type).name,
          fields: (node.selectionSet?.selections ?? [])
            .filter((s) => s.kind === Kind.FIELD)
            .map((s) => s.name.value)
        });
      }
      result = { queryErrors, operations, responseSchema: this.#envelope(dataSchema) };
    } catch (error) {
      result = { queryErrors: [error.message], operations: [], responseSchema: this.#envelope({}) };
    }
    this.cache.set(query, result);
    return result;
  }

  // a response has data (without errors) or errors (data can be null or partial)
  #envelope(dataSchema) {
    return {
      type: 'object',
      properties: { errors: ERRORS_SCHEMA, extensions: { type: 'object' } },
      oneOf: [
        { required: ['data'], not: { required: ['errors'] }, properties: { data: dataSchema } },
        { required: ['errors'] }
      ]
    };
  }

  // a type without ! can also be null
  #typeSchema(type, node) {
    return isNonNullType(type)
      ? this.#innerSchema(type.ofType, node)
      : nullable(this.#innerSchema(type, node));
  }

  #innerSchema(inner, node) {
    if (isListType(inner)) return { type: 'array', items: this.#typeSchema(inner.ofType, node) };
    if (isEnumType(inner)) return { enum: inner.getValues().map((v) => v.name) };
    if (isScalarType(inner)) return this.scalars[inner.name] ?? {};
    // object or interface: only the fields of the selection, nothing more
    const fields = inner.getFields();
    const schema = { type: 'object', additionalProperties: false, required: [], properties: {} };
    for (const child of node.selectionSet?.selections ?? []) {
      if (child.kind !== Kind.FIELD || child.name.value === '__typename') continue;
      const field = fields[child.name.value];
      if (!field) continue;
      const key = child.alias?.value ?? child.name.value;
      schema.properties[key] = this.#typeSchema(field.type, child);
      if (isNonNullType(field.type)) schema.required.push(key);
    }
    return schema;
  }
}

module.exports = { GraphqlSchema, ERRORS_SCHEMA };
