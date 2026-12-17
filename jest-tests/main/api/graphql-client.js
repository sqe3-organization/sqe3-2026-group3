// monday.com has one GraphQL endpoint. This file builds the body and adds the token.
// Every response gets the result of the schema check (res.schemaErrors) and is recorded for the API coverage.
const { RequestManager } = require('../../core/request-manager');
const { validateSchema } = require('../../core/schema-validator');
const apiCoverage = require('../../core/api-coverage');
const { mondaySchema } = require('./api-schema');
const { logger } = require('../../core/logger');
const { config } = require('../../utils/env');
const { wait } = require('../../utils/wait');

// monday.com answers 200 with this error when the complexity budget of the minute is used up
// (it happens when several workers run at the same time). The error says how many seconds to wait.
const BUDGET_EXHAUSTED = 'COMPLEXITY_BUDGET_EXHAUSTED';
const MAX_BUDGET_WAIT_S = 30;
const budgetError = (res) => res.data?.errors?.find((e) => e.extensions?.code === BUDGET_EXHAUSTED);

// name of the first field of the query, used in the logs: create_item, items, me...
const operationName = (query) => query.match(/\{\s*(\w+)/)?.[1] ?? 'graphql';
// only the values that can be counted (true/false and enum values) go to the coverage file
const countable = (args) =>
  Object.fromEntries(
    Object.entries(args).filter(
      ([, value]) =>
        typeof value === 'boolean' || (typeof value === 'string' && /^[a-z_]+$/.test(value))
    )
  );

async function graphql(query, variables = {}, { token = config.token } = {}) {
  // a query that does not match the schema is only a warning: the negative tests send them on purpose
  const queryErrors = mondaySchema().validateQuery(query);
  if (queryErrors.length)
    logger.warn(
      `${operationName(query)}: the query does not match the schema of monday.com: ${queryErrors.join('; ')}`
    );
  const send = () =>
    RequestManager.getInstance().post(
      '',
      { query, variables },
      {
        headers: token === null ? {} : { Authorization: token },
        name: operationName(query)
      }
    );
  let res = await send();
  for (let attempt = 1; budgetError(res) && attempt <= config.retries; attempt++) {
    const seconds = Math.min(
      Number(budgetError(res).extensions.retry_in_seconds) || 5,
      MAX_BUDGET_WAIT_S
    );
    logger.warn(
      `${operationName(query)}: complexity budget exhausted, retry ${attempt} of ${config.retries} in ${seconds} s`
    );
    await wait(seconds * 1000);
    res = await send();
  }
  const schema = mondaySchema();
  // the expected schema is built from the query that was sent and the schema of monday.com
  res.schemaErrors = validateSchema(schema.responseSchema(query), res.data);
  res.queryErrors = queryErrors;
  // the unit tests use fake responses, they are not part of the API coverage
  const calls = config.env === 'unit' ? [] : schema.describe(query, variables);
  for (const call of calls) {
    apiCoverage.record({
      ...call,
      args: Object.keys(call.args),
      argValues: countable(call.args),
      status: res.status,
      outcome: apiCoverage.outcomeOf(res.status, res.data),
      schemaErrors: res.schemaErrors.length
    });
  }
  return res;
}

module.exports = { graphql, operationName };
