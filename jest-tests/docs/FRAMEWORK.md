# jest-tests: API test framework for monday.com

Group 3 framework for the monday.com API (feature: Column values, `change_multiple_column_values`).
Stack: Node 26.13.1, Jest 30, axios, Ajv, winston and ESLint.

## 1. How to run it

```bash
cd jest-tests
npm install
cp .env.example .env        # put your MONDAY_TOKEN in .env
npm run lint                # code conventions
npm run test:unit           # core and utils, no token, a few seconds
npm run test:smoke          # critical path against monday.com, about 1 minute
npm run test:regression     # all the feature tests (about 11 minutes because of the rate limit)
```

| Script                                              | What it does                                                                                    |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `npm test`                                          | The three projects: unit, smoke and regression                                                  |
| `npm run test:unit`                                 | Unit tests of core, utils, the GraphQL client and the scripts. No token                         |
| `npm run test:coverage`                             | Unit tests with code coverage. Fails if core or utils go below the thresholds                   |
| `npm run test:smoke`                                | SMOKE-01 to 05: token, create item, update columns, read, delete                                |
| `npm run test:regression`                           | Every test of every feature (column values and items)                                           |
| `npm run test:column-values` / `test:items`         | The regression of one feature                                                                   |
| `npm run lint` / `npm run lint:fix`                 | ESLint. `lint:fix` only fixes format, never logic                                               |
| `npm run report:logs [runId]`                       | Builds the log report again from `logs/`                                                        |
| `npm run clean:boards [-- --delete]`                | Lists (or deletes) the test boards that a stopped run left behind                               |
| `npm run test:smoke:fail-fast` / `test:fail-fast`   | Stops at the first failed test (section 13)                                                     |
| `npm run test:parallel [-- --testPathPatterns ...]` | Regression with 3 workers (section 14)                                                          |
| `npm run schema:pull`                               | Downloads the GraphQL schema of monday.com to `main/resources/graphql/` (section 12)            |
| `npm run schema:check`                              | Compares the live schema with the saved one, fails on a breaking change of a measured operation |
| `npm run test:performance`                          | Read queries sent many times at once, p95 and error rate against limits (section 15)            |

Choose another environment with `TEST_ENV`, for example `TEST_ENV=ci npm test`.
The environment is a JSON file in `config/environments/`, so a new environment is a new file, not a new `if` or `switch` in the code.
The unit project always uses `unit.json` and a fake token, so it never calls monday.com.

## 1.1 Test organization

The tests are organized in two ways:

- **By area and type** (where the file is): one folder per feature of monday.com and one file per type of test.
- **By importance and moment** (Jest project): `unit`, `smoke` and `regression` in `jest.config.js`.

| Area (folder)         | Owner             | Positive         | Negative         | Boundary         | E2E         | No preconditions         |
| --------------------- | ----------------- | ---------------- | ---------------- | ---------------- | ----------- | ------------------------ |
| `tests/column-values` | Samuel Achi       | positive.test.js | negative.test.js | boundary.test.js | e2e.test.js | no-preconditions.test.js |
| `tests/items`         | Santiago Saavedra | positive.test.js | negative.test.js | boundary.test.js | e2e.test.js | -                        |

| Project      | What                                           | When                                                        | Time    | Token |
| ------------ | ---------------------------------------------- | ----------------------------------------------------------- | ------- | ----- |
| `unit`       | `core`, `utils`, `main`, `scripts` `__tests__` | Every pull request and push (CI job `quality`)              | seconds | No    |
| `smoke`      | `tests/smoke` (critical path, 5 tests)         | Every push to main (CI job `smoke`) and before a regression | ~1 min  | Yes   |
| `regression` | `tests/column-values`, `tests/items`           | Manual (CI `Run workflow`) or local before a delivery       | ~11 min | Yes   |

## 2. Architecture

![architecture](diagrams/architecture.png)

| Layer    | Folder   | It knows about                               | Rule                                                         |
| -------- | -------- | -------------------------------------------- | ------------------------------------------------------------ |
| Test     | `tests/` | Business layer, its own datasets and support | Only steps and checks. No URLs, no axios, no GraphQL text    |
| Business | `main/`  | monday.com: queries, columns, items, boards  | One module per resource. Returns the response, never asserts |
| Core     | `core/`  | HTTP, logs, reports, schemas, fake data      | Does not know monday.com. It could be used for another API   |
| Utils    | `utils/` | Environment, files, time                     | Small helpers used by all the layers                         |

A test never calls axios. The flow of one request is:
`positive.test.js -> columnValuesApi.change() -> graphql() -> RequestManager.getInstance().post() -> monday.com`

## 3. Structure

![structure](diagrams/structure.png)

```
jest-tests/
  config/environments/   default.json, ci.json, unit.json (no secrets)
  core/                  request-manager, logger, schema-validator, graphql-schema, api-coverage, fake-data, reporting/, __tests__/
  main/api/              graphql-client, api-schema, boards-api, groups-api, items-api, column-values-api, users-api
  main/resources/        graphql/ (schema of monday.com), schemas/ (JSON schema), data/test-board.json
  tests/column-values/   no-preconditions, positive, negative, boundary, e2e, e2e-flows
  tests/api-coverage-model.json   operations measured by the API coverage
  tests/items/           positive, negative, boundary, e2e, e2e-flows
  tests/data/            datasets of the tests (JSON and CSV)
  tests/smoke/           critical-path (SMOKE-01 to 05)
  tests/support/         context, hooks, assertions, soft-assertions, data-driven, fail-fast-environment, unit-env
  scripts/               clean-test-boards, graphql-schema
  utils/                 env, data-loader, wait, run-id
  docs/                  this file and the diagrams
```

Data in `main/resources/data` can be used by any test or script (the columns of the test board).
Data in `tests/data` is only for the steps of a test (the rows of a data driven test).

## 4. Request manager (Singleton)

![singleton](diagrams/singleton.png)

`core/request-manager.js` has the only axios instance of the framework.

- `RequestManager.getInstance()` creates the object the first time and returns the same object after that.
- `new RequestManager()` throws an error, so nobody creates a second client by mistake.
- `send()` measures the time of the request, writes the logs and never throws on 4xx or 5xx (`validateStatus`). The test decides what is right.
- Network errors without an answer (`ECONNRESET`, `ETIMEDOUT`, `ECONNREFUSED`, `EAI_AGAIN`, `EPIPE`) and `429` (rate limit) are tried again
  `retries` times (environment file), waiting `retryDelayMs` x attempt or the `Retry-After` of the server. Each retry is a `warn` log.
  A timeout is not tried again, because monday.com may still be working on that request.
- Jest runs each test file in its own module registry, so there is one instance per test file. That is enough because the files run one after the other (`maxWorkers: 1`).

## 5. Logger conventions

The logger is winston (`core/logger.js`). `console.log` is not allowed (ESLint `no-console`).

| Level   | Who writes it      | Example                                                                        |
| ------- | ------------------ | ------------------------------------------------------------------------------ |
| `error` | Core               | Request without response (timeout, DNS), status 5xx                            |
| `warn`  | Core               | Response slower than `maxResponseTimeMs`, retry after a network error or a 429 |
| `info`  | Business and hooks | `Item 123 created on board 456`, `[precondition] ...`, `[postcondition] ...`   |
| `http`  | Core               | `POST change_multiple_column_values -> 200 (412 ms)` (one line per request)    |
| `debug` | Core               | Request body and response body (cut at 2000 characters)                        |

Rules:

- Messages in English, short, with the id of what was created or changed.
- Never log the token or the Authorization header.
- Pre and post conditions start with `[precondition]` and `[postcondition]`.
- The tests do not log. The business layer already logs each action.

Format of the console:
`2026-11-22 21:05:33.120 | INFO  | <host> | pid 1234 | w1 | tests/column-values/positive.test.js | Item 123 created ...`
(date, time with ms, level, machine, process, Jest worker, test file, message)

Files: `logs/<run id>/worker-<n>.log`, one JSON line per log with the same fields plus the test name.
Each Jest worker writes its own file, so parallel runs do not mix their lines.
The levels come from the environment (`logLevel` for the file, `consoleLogLevel` for the console) or from `LOG_LEVEL`.

## 6. Log report

`core/reporting/log-reporter.js` is a Jest reporter. When the run ends it reads the logs of the run and writes
`reports/log-report-<run id>.html` with:

- tests, passed and failed, and the number of logs of each level
- number of requests, average, p95 and max response time
- errors and warnings
- every test with its status, its failure and its own logs
- the logs of beforeAll and afterAll

## 6.1 Execution reports

Each run writes in `reports/` (same run id as the logs):

| File                                 | Reporter                                  | For whom                                                         |
| ------------------------------------ | ----------------------------------------- | ---------------------------------------------------------------- |
| `test-report-<run id>.html`          | jest-html-reporters                       | Anybody: tests by file, status, time and failures                |
| `junit-<run id>.xml`                 | jest-junit                                | Tools: GitHub, Jenkins, test management                          |
| `summary-<run id>.md`                | `core/reporting/summary-reporter.js`      | The team: status by area and owner, known bugs and the last runs |
| `history.csv`                        | `core/reporting/summary-reporter.js`      | One row per run, to compare runs in a row                        |
| `log-report-<run id>.html`           | `core/reporting/log-reporter.js`          | Debug: logs and response times                                   |
| `coverage/`                          | Jest (`--coverage`)                       | Code coverage of core, utils and main                            |
| `api-coverage-<run id>.md` / `.json` | `core/reporting/api-coverage-reporter.js` | API coverage of the run (section 11)                             |

In GitHub Actions the summary is also written in the page of the job.
A `test.failing` (known bug) that fails is shown in two ways: if Jest says that its steps passed, the summary says
`check if the bug was fixed`; if it failed for another reason (for example a network error in `beforeAll`), it shows that error.
`features.json` (in `tests/`) says the feature and the owner of each folder.

## 7. Pre and post conditions, context

| Hook         | Function            | What it does                                            |
| ------------ | ------------------- | ------------------------------------------------------- |
| `beforeAll`  | `useTestBoard(ctx)` | Creates the board and the status, date and text columns |
| `afterAll`   | `useTestBoard(ctx)` | Deletes the board (and everything inside it)            |
| `beforeEach` | `useDelay()`        | Waits `delayBetweenTestsMs` (rate limit of monday.com)  |
| `beforeEach` | `useTestItem(ctx)`  | Creates a new item with the initial values              |
| `afterEach`  | `useTestItem(ctx)`  | Deletes the item, even when the test failed             |

The context (`tests/support/context.js`) has one key per feature: `ctx.boards`, `ctx.items`, `ctx.columnValues`.
A test reads `ctx.items.id` or `ctx.boards.id`, never a loose `id`. Every test file creates its own context
and `ctx.items` is replaced before each test, so a test does not see the item of the test before.

## 8. Data driven tests and datasets

`tests/support/data-driven.js` runs the same steps for each row of a dataset (`test.each`).
Rows with `knownBug` run with `test.failing`: they pass while the defect exists and they fail when monday.com fixes it.

| Dataset                  | Used by                                                       | Rows                                     |
| ------------------------ | ------------------------------------------------------------- | ---------------------------------------- |
| `negative-cases.json`    | negative.test.js                                              | TC-COLVAL-009 to 016 (from Lab 3)        |
| `invalid-values.json`    | negative.test.js                                              | Extra negative cases (GenAI)             |
| `text-values.json`       | boundary.test.js                                              | Text values (GenAI)                      |
| `dates.csv`              | boundary.test.js                                              | Dates and times (GenAI)                  |
| `items/name-limits.json` | items/negative.test.js and items/boundary.test.js (by `type`) | TC-ITEMS-007, 008, 010, 018, 019 and 020 |

To add a case, add a row. The test code does not change.

## 8.1 Unit tests of the core

`core/__tests__/README.md` has the list of files and the prompt used to draft them with GenAI.
They use a local `node:http` server (port 0), spies on the logger and temporary files, never monday.com.
`jest.config.js` has a coverage threshold for `core/` and `utils/` (90% lines), so `npm run test:coverage`
fails if a change leaves the core without tests.

## 8.2 Continuous integration

`.github/workflows/jest-tests.yml`:

| Job       | Trigger                                                                                                                 | Steps                                                                                                                                                 |
| --------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `quality` | Pull request and push                                                                                                   | `npm ci`, lint, unit tests with coverage, `schema:check`, reports as artifact                                                                         |
| `smoke`   | Push to main, and Monday to Friday 12:00 UTC (08:00 Bolivia)                                                            | Smoke with fail fast against monday.com with the `MONDAY_TOKEN` secret                                                                                |
| `monday`  | Manual (`Run workflow`), Mondays 13:00 UTC (09:00 Bolivia) regression, Wednesdays 13:00 UTC (09:00 Bolivia) performance | Suite (regression by default, smoke, column-values, items or performance) 1 to 3 times in a row, clean of test boards, history, artifacts for 30 days |

The schedule (`on.schedule`) only runs on the default branch, so it starts after the merge to main.

Continuous testing, in short:

| When                             | What runs                                    | Reports (artifact of the job)                                                              |
| -------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Every pull request               | lint, unit tests with coverage, schema check | `unit-reports`: HTML, JUnit, coverage                                                      |
| Every push to main               | the same, then smoke with fail fast          | `smoke-reports`: HTML, JUnit, summary, log report, logs                                    |
| Monday to Friday 08:00 (Bolivia) | smoke with fail fast                         | `smoke-reports`                                                                            |
| Monday 09:00 (Bolivia)           | full regression                              | `monday-reports-regression`: HTML, JUnit, summary, history, API coverage, log report, logs |
| Wednesday 09:00 (Bolivia)        | performance (read queries)                   | `monday-reports-performance`: the same plus `performance-<run id>.md`                      |
| Any time (`Run workflow`)        | the suite you pick, 1 to 3 times             | `monday-reports-<suite>`                                                                   |

A failed job sends the usual GitHub email to whoever started the run (or to the last one who changed the schedule).

`testTimeout` (60 s) is in the global part of `jest.config.js`: Jest does not read it inside a project, and there the default is 5 s.

The jobs that use the token share the concurrency group `monday-api`, so two runs never hit the rate limit at the same time.
The run history (`history.csv`) is kept between runs with the cache of GitHub Actions.

## 8.3 E2E flows (Lab 6)

`tests/column-values/e2e-flows.test.js` has three flows that use several operations in the order a user would:

| Id                  | Flow                                                                                                                                                                                                     | Operations                                                                                                                                            |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-COLVAL-021       | Create the item with values (new label), find it by status, change one column (JSON), change two columns (plain string), read the whole item with soft assertions, find it by two columns, clear, delete | create_item, items_page_by_column_values, change_column_value, change_simple_column_value, change_multiple_column_values, items, delete_item          |
| TC-COLVAL-022       | Three items in the top group in a given position, search by status page by page with the cursor, read newest first, change one and search again                                                          | create_item (group, before_at, after_at), items_page_by_column_values (limit, cursor), items (limit, page, newest_first)                              |
| TC-COLVAL-023       | One wrong request to every column API, then the item still has its initial values                                                                                                                        | create_item, change_column_value, change_simple_column_value, items_page_by_column_values                                                             |
| TC-ITEMS-027 to 030 | Items: duplicate, move to a group and to another board, position before and after another item, pages, archive and filter, one error per operation (see `tests/items/README.md`)                         | items, create_item, change_simple_column_value, duplicate_item, move_item_to_group, move_item_to_board, clear_item_updates, archive_item, delete_item |

## 9. Code conventions (ESLint)

`eslint.config.mjs`: 2 spaces, single quotes, semicolons, trailing commas in multiline, `const` when possible,
`===`, camelCase, no unused variables, no `console`, and the recommended Jest rules in the test files.
Files use kebab-case (`column-values-api.js`), tests end in `.test.js` and the test name starts with the TC id.

## 10. How to add a new feature

1. Add the queries in a new module of `main/api/` (for example `groups-api.js`).
2. Add its schemas in `main/resources/schemas/`.
3. Add a key to the context (`groups: {}`) and the hooks it needs in `tests/support/`.
4. Write the tests in `tests/<feature>/` and the datasets in `tests/data/<feature>/`.
5. Add the folder and its owner to `tests/features.json` and to the `regression` project of `jest.config.js`.
6. `npm run lint`, `npm run test:unit` and `npm run test:smoke` before the pull request.

## 11. API coverage

Every call of `graphql()` is recorded in `reports/api-coverage/<run id>/<pid>.jsonl` (operation, arguments with a value,
fields asked, outcome, schema errors, test file). When the run ends, `core/reporting/api-coverage-reporter.js` writes
`reports/api-coverage-<run id>.md` and `.json` (and the GitHub job summary).

The criteria come from _Test Coverage Criteria for RESTful Web APIs_ (Martin-Lopez, Segura and Ruiz-Cortes, 2019),
adapted to GraphQL, where every query or mutation is an endpoint:

| Criterion        | Element                                                | Universe (from the GraphQL schema)            |
| ---------------- | ------------------------------------------------------ | --------------------------------------------- |
| Operations       | query or mutation called at least once                 | operations of `tests/api-coverage-model.json` |
| Parameters       | argument used at least once                            | every argument of those operations            |
| Parameter values | each value of a Boolean or enum argument               | `true`/`false` and the values of the enum     |
| Outcomes         | `ok` and `error` of each operation                     | 2 per operation                               |
| Response fields  | field of the returned type asked in a call that worked | fields of the type (Item has 19)              |

Total = covered elements / all elements. The report also lists what is missing, so the next test is easy to choose.
The universe is not counted by hand: it is read from the schema of monday.com, so it changes when the API changes.
To measure another feature, add its operations to `tests/api-coverage-model.json`.

## 12. Schema verification

monday.com publishes its GraphQL schema (SDL) at `https://api.monday.com/v2/get_schema?format=sdl&version=<API-Version>`, without a token.

1. `npm run schema:pull` saves it in `main/resources/graphql/monday-schema.graphql` (it is in Git, so a change of the API is a visible diff).
2. `core/graphql-schema.js` reads it with the `graphql` library and, for each query that the framework sends, builds the JSON schema of the
   response: only the fields of the selection, their types (ID and String -> string, Int -> integer, enums -> enum), the non null fields
   as `required`, `additionalProperties: false`, and `{ errors }` when it fails.
3. `main/api/graphql-client.js` validates every response with Ajv and adds `res.schemaErrors`. It also validates the query against the
   schema before sending it and writes a `warn` log when it does not match (the negative tests send wrong queries on purpose).
4. `expectCommon()` (`tests/support/assertions.js`) checks `res.schemaErrors` is empty, so every test that uses it checks the schema
   without writing one by hand. The hand written schemas of `main/resources/schemas` stay for business rules (an id made of digits).
5. `npm run schema:check` (CI job `quality`) compares the live schema with the saved one with `findBreakingChanges` of graphql
   and fails only when a measured operation or its type has a breaking change.

## 13. Fail fast and soft assertions

**Fail fast.** `npm run test:smoke:fail-fast` / `npm run test:fail-fast` use `jest.fail-fast.config.js`:
`bail: 1` (Jest starts no other test file after a file with a failure) plus `tests/support/fail-fast-environment.js`,
a test environment that, after the first failed test or hook, skips the next tests and the next `describe` blocks of that file
(their `beforeAll` does not create boards). `afterAll` and `afterEach` still run, so the data is cleaned.
A `test.failing` (known bug) does not stop the run. The CI smoke job uses it, because smoke is a build verification test.

**Soft assertions.** Jest only has hard assertions. `tests/support/soft-assertions.js` gives `softly(check => ...)`:
every `check(label, fn)` runs, the failures are logged with `[soft]` and the test fails once at the end with all of them.
Used in TC-COLVAL-021 step 5 to check all the fields of the item. Not used for preconditions or ids needed by the next steps.

## 14. Parallel execution

`npm run test:parallel` runs the regression with 3 Jest workers (one test file per worker). Each file creates its own board
(unique name) and context, the logs are one file per worker and the API coverage one file per process, so the files do not share data.

Results of `tests/column-values` (85 tests, 6 files) on 2026-12-05:

| Run                                | Time  | Result    | Retries (429 / budget) |
| ---------------------------------- | ----- | --------- | ---------------------- |
| Sequential (`maxWorkers: 1`)       | 529 s | 85 passed | 0 / 0                  |
| 3 workers, before the budget retry | 288 s | 33 failed | 49 / not retried       |
| 6 workers, before the budget retry | 292 s | 32 failed | 64 / not retried       |
| 3 workers, with the budget retry   | 402 s | 85 passed | 38 / 16                |

What we learned:

- There are no data collisions: every file has its own board and context. Inside one file the tests share `ctx.items`,
  so `test.concurrent` must not be used there (and the E2E steps depend on the step before).
- The limit is monday.com: all the workers use the same token and the same complexity budget per minute. When it is used up,
  monday.com answers **200** with the error `COMPLEXITY_BUDGET_EXHAUSTED` and `retry_in_seconds`, which the request manager did not retry.
  `graphql-client.js` now waits that time and sends the request again (`retries` of the environment).
- A failed `afterAll` (budget error in `delete_board`) leaves boards behind: `npm run clean:boards -- --delete` removes them.
- More than 3 workers does not help: 6 workers took the same time as 3, because the budget is the bottleneck.
- CI keeps `maxWorkers: 1` and the `monday-api` concurrency group. Parallel is for local runs or for a second token.

## 15. Performance tests (Lab 7)

Jest is not a load tool (no virtual users, no ramp up), but a small load can be made with what we have:
`core/performance.js` sends N requests with C of them in flight and returns avg, p50, p90, p95, p99, max, rps and the error rate.

- `main/api/performance-api.js` has three read queries (small `me`, medium `boards`, large `__schema`).
  They go through the RequestManager with `retries: 0`, so a 429 or `COMPLEXITY_BUDGET_EXHAUSTED` is counted, not hidden.
- `tests/performance/read-queries.test.js` runs each query and checks `config.performance` (`p95Ms`, `errorRatePct`).
  It writes `reports/performance-<runId>.md` with one row per query.
- It has its own config (`jest.performance.config.js`), so `npm test` does not send this load to monday.com.

```bash
npm run test:performance                                      # 30 requests, 3 at a time (config.performance)
PERF_REQUESTS=60 PERF_CONCURRENCY=10 npm run test:performance # another load
```

Only queries, never mutations: monday.com is a shared service with a rate limit, and a load of writes would fill the account.
For bigger loads (ramp up, spike, many virtual users) we use `postman performance run` with the collections in
`postman/collections/load-*` (see `postman/local-app/README.md`).

The end to end flow under load is in Postman, `postman/collections/column-values/Performance`: Setup creates its own board
with the status, date4 and text columns, each virtual user of Load repeats create a task, move it to Done (three columns in one request),
read the values back and delete it, and Teardown deletes the board. The steps are in the description of the folder.
A 429 fails the status and errors tests, so the Failure % of the run is the share of requests that monday.com throttled.

## 16. When a test fails (debugging)

1. **Read the failure.** The console and `test-report-<run id>.html` show the test, the step and the expected and received values.
   With soft assertions every wrong field is listed, not only the first one.
2. **Is it a known bug?** If the test is a `test.failing` (BUG-01, BUG-02, BUG-03, BUG-ITEMS-*) and it now fails,
   monday.com may have fixed the bug: check the summary (`check if the bug was fixed`) and move the row out of `knownBug`.
3. **Is it the environment?** Look at the error before blaming the code:
   - `401` / `Not Authenticated`: the token in `.env` or in the `MONDAY_TOKEN` secret is wrong or expired.
   - `UserUnauthorizedException` (403): the account cannot write any more (for example an expired trial). `useTestBoard` stops with this message.
   - `429` / `COMPLEXITY_BUDGET_EXHAUSTED`: rate limit. The RequestManager already retried; wait a minute or raise `delayBetweenTestsMs`.
   - Timeout or `ECONNRESET`: network. Run again; if it passes, it was not the test.
4. **Follow the requests.** Open `log-report-<run id>.html` (or `logs/<run id>/worker-<n>.log`) and filter by the test name:
   every request has its operation, status and time (`http`), and with `LOG_LEVEL=debug` also the body sent and received.
5. **Run only that test** to repeat it fast: `npx jest --selectProjects regression -t "TC-COLVAL-004"`.
   Add `--runInBand` so the logs are in order, and `LOG_LEVEL=debug` to see the bodies.
6. **Reproduce it outside the framework.** Send the same query from the Postman collection (`postman/collections/column-values`)
   or the monday.com API playground. If Postman gets the same answer, it is the API (open a defect); if not, it is our code or data.
7. **Fix and check.** Fix the test, the data (dataset row) or the core, run `npm run lint` and `npm run test:unit`,
   then the feature (`npm run test:column-values`). Boards left by a stopped run: `npm run clean:boards -- --delete`.
8. **Write it down.** A defect of the API goes to the defect report with the request, the response and the steps;
   the test stays as `test.failing` with the bug id until it is fixed.
