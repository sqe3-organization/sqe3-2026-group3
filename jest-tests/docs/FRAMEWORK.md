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

| Script | What it does |
|---|---|
| `npm test` | The three projects: unit, smoke and regression |
| `npm run test:unit` | Unit tests of core, utils, the GraphQL client and the scripts. No token |
| `npm run test:coverage` | Unit tests with code coverage. Fails if core or utils go below the thresholds |
| `npm run test:smoke` | SMOKE-01 to 05: token, create item, update columns, read, delete |
| `npm run test:regression` | Every test of every feature (column values and items) |
| `npm run test:column-values` / `test:items` | The regression of one feature |
| `npm run lint` / `npm run lint:fix` | ESLint. `lint:fix` only fixes format, never logic |
| `npm run report:logs [runId]` | Builds the log report again from `logs/` |
| `npm run clean:boards [-- --delete]` | Lists (or deletes) the test boards that a stopped run left behind |

Choose another environment with `TEST_ENV`, for example `TEST_ENV=ci npm test`.
The environment is a JSON file in `config/environments/`, so a new environment is a new file, not a new `if` or `switch` in the code.
The unit project always uses `unit.json` and a fake token, so it never calls monday.com.

## 1.1 Test organization

The tests are organized in two ways:

- **By area and type** (where the file is): one folder per feature of monday.com and one file per type of test.
- **By importance and moment** (Jest project): `unit`, `smoke` and `regression` in `jest.config.js`.

| Area (folder) | Owner | Positive | Negative | Boundary | E2E | No preconditions |
|---|---|---|---|---|---|---|
| `tests/column-values` | Samuel Achi | positive.test.js | negative.test.js | boundary.test.js | e2e.test.js | no-preconditions.test.js |
| `tests/items` | Santiago Saavedra | create, read, update, delete (positive cases) | same files (negative cases) | name-limits dataset | item-crud-e2e.test.js | - |

| Project | What | When | Time | Token |
|---|---|---|---|---|
| `unit` | `core`, `utils`, `main`, `scripts` `__tests__` | Every pull request and push (CI job `quality`) | seconds | No |
| `smoke` | `tests/smoke` (critical path, 5 tests) | Every push to main (CI job `smoke`) and before a regression | ~1 min | Yes |
| `regression` | `tests/column-values`, `tests/items` | Manual (CI `Run workflow`) or local before a delivery | ~11 min | Yes |

## 2. Architecture

![architecture](diagrams/architecture.png)

| Layer | Folder | It knows about | Rule |
|---|---|---|---|
| Test | `tests/` | Business layer, its own datasets and support | Only steps and checks. No URLs, no axios, no GraphQL text |
| Business | `main/` | monday.com: queries, columns, items, boards | One module per resource. Returns the response, never asserts |
| Core | `core/` | HTTP, logs, reports, schemas, fake data | Does not know monday.com. It could be used for another API |
| Utils | `utils/` | Environment, files, time | Small helpers used by all the layers |

A test never calls axios. The flow of one request is:
`positive.test.js -> columnValuesApi.change() -> graphql() -> RequestManager.getInstance().post() -> monday.com`

## 3. Structure

![structure](diagrams/structure.png)

```
jest-tests/
  config/environments/   default.json, ci.json, unit.json (no secrets)
  core/                  request-manager, logger, schema-validator, fake-data, reporting/, __tests__/
  main/api/              graphql-client, boards-api, groups-api, items-api, column-values-api, users-api
  main/resources/        schemas/ (JSON schema), data/test-board.json (data used by any test)
  tests/column-values/   no-preconditions, positive, negative, boundary, e2e
  tests/items/           create-item, read-item, update-item, delete-item, item-crud-e2e
  tests/data/            datasets of the tests (JSON and CSV)
  tests/smoke/           critical-path (SMOKE-01 to 05)
  tests/support/         context, hooks, assertions, data-driven, unit-env
  scripts/               clean-test-boards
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

| Level | Who writes it | Example |
|---|---|---|
| `error` | Core | Request without response (timeout, DNS), status 5xx |
| `warn` | Core | Response slower than `maxResponseTimeMs`, retry after a network error or a 429 |
| `info` | Business and hooks | `Item 123 created on board 456`, `[precondition] ...`, `[postcondition] ...` |
| `http` | Core | `POST change_multiple_column_values -> 200 (412 ms)` (one line per request) |
| `debug` | Core | Request body and response body (cut at 2000 characters) |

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

| File | Reporter | For whom |
|---|---|---|
| `test-report-<run id>.html` | jest-html-reporters | Anybody: tests by file, status, time and failures |
| `junit-<run id>.xml` | jest-junit | Tools: GitHub, Jenkins, test management |
| `summary-<run id>.md` | `core/reporting/summary-reporter.js` | The team: status by area and owner, known bugs and the last runs |
| `history.csv` | `core/reporting/summary-reporter.js` | One row per run, to compare runs in a row |
| `log-report-<run id>.html` | `core/reporting/log-reporter.js` | Debug: logs and response times |
| `coverage/` | Jest (`--coverage`) | Code coverage of core, utils and main |

In GitHub Actions the summary is also written in the page of the job.
A `test.failing` (known bug) that fails is shown in two ways: if Jest says that its steps passed, the summary says
`check if the bug was fixed`; if it failed for another reason (for example a network error in `beforeAll`), it shows that error.
`features.json` (in `tests/`) says the feature and the owner of each folder.

## 7. Pre and post conditions, context

| Hook | Function | What it does |
|---|---|---|
| `beforeAll` | `useTestBoard(ctx)` | Creates the board and the status, date and text columns |
| `afterAll` | `useTestBoard(ctx)` | Deletes the board (and everything inside it) |
| `beforeEach` | `useDelay()` | Waits `delayBetweenTestsMs` (rate limit of monday.com) |
| `beforeEach` | `useTestItem(ctx)` | Creates a new item with the initial values |
| `afterEach` | `useTestItem(ctx)` | Deletes the item, even when the test failed |

The context (`tests/support/context.js`) has one key per feature: `ctx.boards`, `ctx.items`, `ctx.columnValues`.
A test reads `ctx.items.id` or `ctx.boards.id`, never a loose `id`. Every test file creates its own context
and `ctx.items` is replaced before each test, so a test does not see the item of the test before.

## 8. Data driven tests and datasets

`tests/support/data-driven.js` runs the same steps for each row of a dataset (`test.each`).
Rows with `knownBug` run with `test.failing`: they pass while the defect exists and they fail when monday.com fixes it.

| Dataset | Used by | Rows |
|---|---|---|
| `negative-cases.json` | negative.test.js | TC-COLVAL-009 to 016 (from Lab 3) |
| `invalid-values.json` | negative.test.js | Extra negative cases (GenAI) |
| `text-values.json` | boundary.test.js | Text values (GenAI) |
| `dates.csv` | boundary.test.js | Dates and times (GenAI) |
| `items/name-limits.json` | create-item and update-item | TC-ITEMS-007, 008, 010, 018, 019 and 020 |

To add a case, add a row. The test code does not change.

## 8.1 Unit tests of the core

`core/__tests__/README.md` has the list of files and the prompt used to draft them with GenAI.
They use a local `node:http` server (port 0), spies on the logger and temporary files, never monday.com.
`jest.config.js` has a coverage threshold for `core/` and `utils/` (90% lines), so `npm run test:coverage`
fails if a change leaves the core without tests.

## 8.2 Continuous integration

`.github/workflows/jest-tests.yml`:

| Job | Trigger | Steps |
|---|---|---|
| `quality` | Pull request and push | `npm ci`, lint, unit tests with coverage, reports as artifact |
| `smoke` | Push to main | Smoke against monday.com with the `MONDAY_TOKEN` secret |
| `monday` | Manual (`Run workflow`) | Suite (regression, smoke, column-values or items) 1 to 3 times in a row, clean of test boards, history, artifacts for 30 days |

`testTimeout` (60 s) is in the global part of `jest.config.js`: Jest does not read it inside a project, and there the default is 5 s.

The jobs that use the token share the concurrency group `monday-api`, so two runs never hit the rate limit at the same time.
The run history (`history.csv`) is kept between runs with the cache of GitHub Actions.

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
