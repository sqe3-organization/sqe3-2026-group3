# Items tests (TC-ITEMS)

Owner: Santiago Saavedra. Feature: create, read, rename, delete and archive items.

```bash
cd jest-tests
npm run test:items
```

One file per type of test, the same as `tests/column-values`:

| File | Type | Tests |
|---|---|---|
| `positive.test.js` | Positive | TC-ITEMS-001 to 005, 017, 022, 023, 026 |
| `negative.test.js` | Negative | TC-ITEMS-009 to 015, 020, 021, 024, 025 |
| `boundary.test.js` | Boundary | TC-ITEMS-006, 007, 008, 018, 019 |
| `e2e.test.js` | E2E | TC-ITEMS-016 |
| `e2e-flows.test.js` | E2E | TC-ITEMS-027 to 030 (Lab 6, API coverage) |

By moment of execution, the Items tests are part of the `regression` project. The critical path of an item (create, update, read and delete) is also in `tests/smoke`.

The name limits (007, 008, 010, 018, 019, 020) are rows of `../data/items/name-limits.json`. The `type` field says which file runs each row, and the shared steps are in `../support/items-steps.js`.

Known defects, written with `test.failing`, so they pass while monday.com has the bug and fail when it is fixed:

| Id | Test | Behavior |
|---|---|---|
| BUG-ITEMS-01 | TC-ITEMS-006 | `<test>` is removed from the item name |
| BUG-ITEMS-02 | TC-ITEMS-016 step 7 | Renaming a deleted item returns data instead of an error |
| BUG-ITEMS-03 | TC-ITEMS-019 | A 256 character name is ignored without an error |

## Unit tests of the Items business layer (Lab 5)

`main/__tests__/items-api.test.js` and `main/__tests__/groups-api.test.js` check `main/api/items-api.js` and `main/api/groups-api.js` without monday.com: they replace `RequestManager.post` with a Jest spy that returns fake responses, so they run in the `unit` project with the fake token.

```bash
npx jest --selectProjects unit --testPathPatterns "main/__tests__/(items|groups)-api"
```

Result: 21 tests, 100% of the lines and branches of both files.

Prompt used with GenAI (Claude):

```text
I have an API test framework for monday.com in Node with Jest 30 (CommonJS). The business layer
of my feature is main/api/items-api.js and main/api/groups-api.js (code below). They call
graphql() from main/api/graphql-client.js, which calls RequestManager.getInstance().post().

Write unit tests for both modules:
- No calls to monday.com: spy on RequestManager.getInstance().post with jest.spyOn and return fake
  responses ({ status, data }). Restore the mocks after each test.
- The tests run with TEST_ENV=unit and the token "unit-token".
- Check what is sent (query and variables), the token (null sends no Authorization header),
  what each function returns, and the log of each result with a spy on logger.info:
  created / not created with the error code, deleted / not deleted, renamed with the name that
  monday.com answered, archived, long names cut at 40 characters with their length.
- Cover the errors: GraphQL error with a code, error without a code (HTTP status), item or board
  that does not exist.
- Follow the ESLint rules of the project: 2 spaces, single quotes, semicolons, trailing commas.
- No comments in the code. Short test names in English that say the expected behavior.
Answer with the two test files only.
```

Procedure: run the answer with `--coverage` on the two files, check that every test fails when the code it checks is changed on purpose, add the cases for the branches that were not covered (error without a code, board without groups) and run `npm run lint`.

## API coverage (Lab 6)

The Items operations are in `tests/api-coverage-model.json` (key `items`): `items`, `create_item`, `change_simple_column_value`, `duplicate_item`, `move_item_to_group`, `move_item_to_board`, `clear_item_updates`, `archive_item` and `delete_item`. The universe of each criterion (arguments, Boolean and enum values, outcomes and fields of `Item`) is read from the GraphQL schema of monday.com, and every run of `npm run test:items` writes `reports/api-coverage-<run id>.md`.

| Criterion | Before (Lab 5 tests) | After (with `e2e-flows.test.js`) |
|---|---|---|
| Operations | 5 / 9 (55.6%) | 9 / 9 (100%) |
| Parameters (arguments) | 11 / 30 (36.7%) | 29 / 30 (96.7%) |
| Parameter values (Boolean / enum) | 0 / 12 (0%) | 12 / 12 (100%) |
| Outcomes (ok / error) | 8 / 18 (44.4%) | 18 / 18 (100%) |
| Response fields | 13 / 171 (7.6%) | 162 / 171 (94.7%) |
| **Total** | **37 / 240 (15.4%)** | **230 / 240 (95.8%)** |

Runs of 2026-12-06: before `2026-12-06-19-48-03` (32 tests), after `2026-12-06-19-59-05` (54 tests, all passed).

The end-to-end flows that raised the coverage:

| Id | Flow | Operations and arguments |
|---|---|---|
| TC-ITEMS-027 | Create an item with a new status label, duplicate it without and with updates, move one copy to the second group, read the three items with soft assertions, delete them | create_item (create_labels_if_missing: true), duplicate_item (with_updates: false / true), move_item_to_group, items, delete_item |
| TC-ITEMS-028 | Create A, then B before A and C after A, rename A and B, list them two per page newest first, list them without newest_first (sorted by id), archive C and filter it with exclude_nonactive | create_item (position_relative_method, relative_to), change_simple_column_value (create_labels_if_missing), items (limit, page, newest_first, exclude_nonactive), archive_item |
| TC-ITEMS-029 | Create an item with values, clear its updates, move it to another board mapping its columns, read it and check the source board is empty | clear_item_updates, move_item_to_board (columns_mapping), items |
| TC-ITEMS-030 | One request with an item that does not exist to every operation, and `items` with an invalid token | error outcome of every operation |

What the flows showed about the API:
- With `newest_first: true`, `items` returns the newest item first (C, B, A). Without it, the items come sorted by id, not by creation time nor by position in the board: the ids are not created in order (in one run C, created last, got the smallest id). The first version of step 5 expected the order of the board and passed only because the ids were in that order by chance; the parallel run showed it.
- `items` with `page: 0` is accepted without an error.
- `clear_item_updates` of an item that does not exist answers `DOWNSTREAM_SERVICE_ERROR`, not `InvalidItemIdException` like the other operations.

Not covered: the `linked_items` field (it needs a connect boards column and a second board linked to the item) and `move_item_to_board(subitems_columns_mapping)` (it needs subitems).

## Fail fast and soft assertions (Lab 6)

```bash
npm run test:items:fail-fast
```

It uses `jest.fail-fast.config.js` of the framework: `bail: 1` plus the fail fast environment, so after the first failed test the rest of the Items tests are skipped. It is useful before a long regression, when the first failure (an expired token, monday.com down) makes the other results useless.

Soft assertions (`tests/support/soft-assertions.js`) are used where several fields of one response are checked and none depends on the other: step 5 of TC-ITEMS-027 (groups, status, text, state, board and url of the original item and its two copies) and step 4 of TC-ITEMS-029 (board, group, columns and state of the moved item, and the empty source board). Every failed check is in the log with `[soft]` and the test fails once with all of them. Preconditions and ids needed by the next step keep hard assertions.

Run with an invalid token on 2026-12-06 (`set MONDAY_TOKEN=invalid_token_123`):

| Command | Result | Time | Exit code |
|---|---|---|---|
| `npm run test:items` | 5 suites failed, 54 tests failed | 4.2 s | 1 |
| `npm run test:items:fail-fast` | 5 suites skipped, 54 tests skipped | 3.9 s | **0** |
| `npm run test:smoke:fail-fast` | skipped | - | **0** |

Defect found in the fail fast environment: when a `beforeAll` hook fails (the board cannot be created), `fail-fast-environment.js` marks every test of the file as `skip` instead of letting Jest report them as failed. No test fails, so `bail` does not stop the run and the exit code is 0. The CI `smoke` job uses fail fast, so an expired `MONDAY_TOKEN` would give a green run. Suggested fix for the framework: after a `hook_failure` of `beforeAll`, let the tests of that describe fail (only skip the next describe blocks), and add a unit test that checks the exit code of a run whose `beforeAll` fails.

## Parallel execution (Lab 6)

```bash
npm run test:parallel -- --testPathPatterns tests/items
```

`test:parallel` runs the regression with 3 Jest workers, one test file per worker. Each Items file creates its own board, groups and context, so two files never touch the same item.

Runs of 2026-12-06 (54 tests, 5 files):

| Run | Time | Result | Budget or 429 retries | Boards left |
|---|---|---|---|---|
| Sequential (`npm run test:items`, 1 worker) | 309.7 s | 54 passed | 0 | 0 |
| 3 workers, first run | 131.3 s | 53 passed, 1 failed (TC-ITEMS-028 step 5) | 0 | 0 |
| 3 workers, after fixing step 5 | 129.7 s | 54 passed | 0 | 0 |

What we saw:
- 58% less time. The longest file (`e2e-flows.test.js`, about 130 s) is now the time of the whole run, so more than 3 workers would not help: the other four files finish while it runs.
- No data collisions: every file has its own board and the steps that share items stay in one `describe`, which runs in order inside its worker.
- No `COMPLEXITY_BUDGET_EXHAUSTED` and no 429. The Items requests are cheap and `delayBetweenTestsMs` (4 s) still applies inside each worker. Column values, with heavier queries, needed the budget retry of the GraphQL client (see `docs/FRAMEWORK.md`, section 14).
- The failure of the first run was not caused by the parallel run. It showed a wrong assumption of step 5 (order of `items` without `newest_first`), fixed in this branch.
- The log of the run has one file per worker (`logs/<run id>/worker-<n>.log`), so the lines of the three workers do not mix. Worker 1 ran 2 files, workers 2 and 3 ran the rest.
- CI keeps one worker, because the token is shared with the other jobs of the `monday-api` concurrency group.

## Performance (Lab 7)

### What the tools can do

- **Postman.** The desktop app has a Performance run type (Collection Runner): virtual users with the profiles fixed, ramp up,
  spike and peak, a data file per virtual user, and a live chart of throughput, response time and errors. The Postman CLI does
  the same from a terminal with `postman performance run <collection or folder>`, on the local machine or on Postman Cloud,
  with `--pass-if "less_than(p95, 500)"` thresholds and `--output ndjson` for CI. Limits found with the Items collection: a local
  folder does not inherit the auth of its collection, `--setup-collection` and `--teardown-collection` only take cloud ids, and
  performance runs do not read the Postman Vault. Results: `docs/items/lab7-load-results-2026-12-12.md`.
- **Jest.** It is a test runner, not a load tool: no virtual users, no ramp up, no live chart. What it does have is async code,
  so a test can keep several requests in flight, and the framework already has `core/performance.js` (concurrency limit,
  avg, p50, p90, p95, p99, rps, error rate and thresholds) and a RequestManager that can send with `retries: 0`.
- **Other tools** (k6, Artillery, autocannon) generate real load and ramp profiles, but they would be a second stack with their
  own scripts and reports, and monday.com already stops the load at 5 virtual users with the trial account.

### Proposal, implemented

Keep functional and performance tests in the same framework: Jest measures the Items reads under a small, repeatable load
in every run, and the Postman CLI is used for the big loads (ramp up, spike) and for the write flow.

- `main/api/items-performance-api.js` has three reads of growing size: `itemById` (id, name, state), `itemDetails` (every field
  and column value of one item) and `boardItemsPage` (one page of 25 items of the board, with every field). They are sent once,
  with `retries: 0`, so a 429 or `COMPLEXITY_BUDGET_EXHAUSTED` is counted and not hidden by the retries of the framework.
- `tests/performance/items-queries.test.js` creates a board with 20 items (the board is deleted at the end), runs each read
  `PERF_REQUESTS` times with `PERF_CONCURRENCY` in flight, checks `config.performance` (p95 and error rate) and writes
  `reports/performance-items-<run id>.md` with the average size of the answer next to the times.
- It runs with the performance config, so `npm test` and the regression never send this load. The weekly performance job of CI
  (`npm run test:performance`, Wednesdays) runs it with the read queries of the framework.
- `main/__tests__/items-performance-api.test.js` checks the queries, the token, `retries: 0`, the GraphQL errors and the size
  without monday.com (unit project, 100% of the file).

```bash
npm run test:performance:items                                        # 30 requests per read, 3 at a time
set PERF_REQUESTS=60& set PERF_CONCURRENCY=10& npm run test:performance:items   # another load (Windows cmd)
```

Run `2026-12-12-02-33-31` (30 requests per read, 3 at a time, board with 20 items):

| Read | Avg size (bytes) | rps | avg ms | p50 ms | p95 ms | max ms | errors |
|---|---|---|---|---|---|---|---|
| itemById | 156 | 16.0 | 180 | 175 | 223 | 243 | 0% |
| itemDetails | 827 | 12.1 | 241 | 230 | 311 | 341 | 0% |
| boardItemsPage | 14929 | 3.9 | 769 | 727 | 1026 | 1146 | 0% |

The time grows with the data that monday.com has to read and send: 5 times the size from `itemById` to `itemDetails` adds 60 ms,
and the page of 25 full items (almost 100 times the size) takes 4 times as long. The three reads pass the limits of
`config.performance` (p95 under 2500 ms, 0% errors).

Run `2026-12-12-02-35-12` with `PERF_REQUESTS=60` and `PERF_CONCURRENCY=10`:

| Read | rps | avg ms | p95 ms | errors |
|---|---|---|---|---|
| itemById | 49.5 | 178 | 215 | 0% |
| itemDetails | 38.0 | 246 | 330 | 0% |
| boardItemsPage | 13.2 | 728 | 890 | 0% |

With 10 requests in flight the throughput goes up about 3 times and the response time stays the same, and there is no 429:
each read lasts a few seconds and only reads, so it does not reach the budget of the minute. The 429 of the Postman runs comes
from sustained load: 5 or more virtual users sending the read, create, rename and delete flow without pause for a minute or more.
