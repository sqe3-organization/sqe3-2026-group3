# Unit tests of the core

These tests check the core layer and the utils without monday.com and without the real token.
They run in the `unit` project (`npm run test:unit`, `npm run test:coverage`) with
`config/environments/unit.json`: timeout of 500 ms, slow limit of 100 ms and the token `unit-token`.

| File                                                           | What it checks                                                                                                                                                             |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `request-manager.test.js`                                      | Singleton, headers, status codes, duration, logs, timeout and connection errors                                                                                            |
| `logger.test.js`                                               | JSON lines in the log file of the run, levels, test file and test name                                                                                                     |
| `log-report.test.js`                                           | Reading the logs, request stats and the HTML of the log report                                                                                                             |
| `run-summary.test.js`                                          | Summary by area and owner, known bugs, history of the runs                                                                                                                 |
| `core-utils.test.js`                                           | Schema validator, fake data, CSV loader (Lab 4)                                                                                                                            |
| `../../utils/__tests__/*.test.js`                              | env, data loader, wait and run id                                                                                                                                          |
| `../../main/__tests__/graphql-client.test.js`                  | Body, token and operation name sent to the request manager, retry on `COMPLEXITY_BUDGET_EXHAUSTED`, query errors                                                           |
| `../../main/__tests__/items-api.test.js`, `groups-api.test.js` | Business layer of Items: queries and variables sent, token, ids returned, the log of each result and the parsing of the columns (Lab 5, prompt in `tests/items/README.md`) |
| `graphql-schema.test.js`                                       | JSON schema built from a GraphQL schema and a query, query validation, arguments and fields (Lab 6)                                                                        |
| `api-coverage.test.js`                                         | Calls recorded per run, outcome of a call, the five coverage criteria and the report (Lab 6)                                                                               |
| `../../tests/support/__tests__/*.test.js`                      | Soft assertions and the fail fast environment (Lab 6)                                                                                                                      |

## Prompt used with GenAI (Lab 5)

The tests were drafted with a GenAI chat assistant and then reviewed and run one by one.
The prompt gave the code of each module, so the AI did not have to guess the API:

```text
I have an API test framework in Node 26 with Jest 30 (CommonJS). The core layer must be stable,
so I need unit tests for it. Below is the code of: core/request-manager.js (Singleton with axios),
core/logger.js (winston, one JSON line per log in logs/<runId>/worker-<n>.log),
core/reporting/log-report.js, core/reporting/run-summary.js, main/api/graphql-client.js,
utils/env.js, utils/data-loader.js, utils/wait.js and utils/run-id.js.

Rules:
- No calls to monday.com. For HTTP use a local server with node:http on port 0.
- The tests run with TEST_ENV=unit (config/environments/unit.json): timeoutMs 500,
  maxResponseTimeMs 100, token "unit-token".
- Check behavior, not the implementation: status codes that do not throw, the duration,
  the headers that arrive to the server, the log lines (spy on the logger), errors without response
  (timeout and connection refused).
- For env.js use jest.isolateModules and restore process.env after each test.
- For wait use fake timers.
- Temporary files go to os.tmpdir().
- Follow the ESLint rules: 2 spaces, single quotes, semicolons, trailing commas, no console.
- One file per module, short test names in English that say the expected behavior.
Answer with the test files only, each one in a code block with its path.
```

Procedure: save the answer without changes, run `npm run test:coverage`, fix what was wrong
(see the table in the Lab 5 document) and repeat until the thresholds of `jest.config.js` pass.
