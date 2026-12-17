// Gets the GraphQL schema of monday.com from the application itself (no token needed).
// usage: npm run schema:pull    -> downloads the schema of the API-Version of config to main/resources/graphql
//        npm run schema:check   -> compares the live schema with the saved one and fails when an operation
//                                  that the framework measures (tests/api-coverage-model.json) has a breaking change
const fs = require('node:fs');
const axios = require('axios');
const { buildSchema, findBreakingChanges, findDangerousChanges } = require('graphql');
const { schemaUrl, SDL_FILE } = require('../main/api/api-schema');
const model = require('../tests/api-coverage-model.json');

async function download(url = schemaUrl()) {
  const res = await axios.get(url, { responseType: 'text', timeout: 30000 });
  if (!String(res.data).includes('type Mutation'))
    throw new Error(`${url} did not return a GraphQL schema`);
  return res.data;
}

// types that the measured operations use: Mutation.x, Query.y and the type they return
function watchedNames(schema) {
  const names = new Set();
  for (const scope of Object.values(model)) {
    for (const { kind, name } of scope.operations) {
      const root = kind === 'mutation' ? 'Mutation' : 'Query';
      names.add(`${root}.${name}`);
      const field = (
        kind === 'mutation' ? schema.getMutationType() : schema.getQueryType()
      ).getFields()[name];
      if (field) names.add(String(field.type).replace(/[[\]!]/g, ''));
    }
  }
  return [...names];
}

// changes from the saved schema to the live one, only the ones about the watched names
function compare(savedSdl, liveSdl) {
  const saved = buildSchema(savedSdl, { assumeValidSDL: true });
  const live = buildSchema(liveSdl, { assumeValidSDL: true });
  const watched = watchedNames(saved);
  const relevant = (change) =>
    watched.some(
      (name) =>
        change.description.startsWith(`${name}.`) || change.description.startsWith(`${name} `)
    );
  return {
    watched,
    breaking: findBreakingChanges(saved, live).filter(relevant),
    dangerous: findDangerousChanges(saved, live).filter(relevant),
    same: savedSdl === liveSdl
  };
}

async function main(command = process.argv[2]) {
  const live = await download();
  if (command === 'pull') {
    fs.writeFileSync(SDL_FILE, live);
    process.stdout.write(
      `Schema saved in ${SDL_FILE} (${live.length} characters) from ${schemaUrl()}\n`
    );
    return 0;
  }
  const result = compare(fs.readFileSync(SDL_FILE, 'utf8'), live);
  process.stdout.write(`Watched: ${result.watched.join(', ')}\n`);
  process.stdout.write(
    result.same
      ? 'The live schema is the same as the saved one.\n'
      : 'The live schema changed since the last pull.\n'
  );
  for (const change of result.dangerous) process.stdout.write(`dangerous: ${change.description}\n`);
  for (const change of result.breaking) process.stdout.write(`BREAKING: ${change.description}\n`);
  return result.breaking.length ? 1 : 0;
}

if (require.main === module) {
  main()
    .then((code) => process.exit(code))
    .catch((error) => {
      process.stderr.write(`${error.message}\n`);
      process.exit(1);
    });
}

module.exports = { compare, watchedNames, download };
