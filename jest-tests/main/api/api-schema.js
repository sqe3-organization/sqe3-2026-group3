// The GraphQL schema of monday.com, downloaded with `npm run schema:pull`.
// From this file the framework gets, for every query it sends, the JSON schema of the response.
const path = require('node:path');
const { GraphqlSchema } = require('../../core/graphql-schema');
const { config } = require('../../utils/env');

const SDL_FILE = path.join(__dirname, '..', 'resources', 'graphql', 'monday-schema.graphql');
const schemaUrl = (version = config.api.headers['API-Version']) =>
  `${config.api.baseUrl.replace(/\/$/, '')}/get_schema?format=sdl&version=${version}`;

// what monday.com sends for its own scalars
const SCALARS = {
  JSON: { type: 'string' }, // value, settings_str...: a JSON text, not an object
  Date: { type: 'string' },
  ISO8601DateTime: { type: 'string' },
};

let schema;
// loaded once per test file (about 80 ms)
function mondaySchema() {
  schema ??= GraphqlSchema.fromFile(SDL_FILE, { scalars: SCALARS });
  return schema;
}

module.exports = { mondaySchema, schemaUrl, SDL_FILE, SCALARS };
