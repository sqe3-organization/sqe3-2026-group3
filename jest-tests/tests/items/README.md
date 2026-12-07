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
| TC-ITEMS-028 | Create A, then B before A and C after A, rename A and B, list them two per page newest first, list them in the order of the board, archive C and filter it with exclude_nonactive | create_item (position_relative_method, relative_to), change_simple_column_value (create_labels_if_missing), items (limit, page, newest_first, exclude_nonactive), archive_item |
| TC-ITEMS-029 | Create an item with values, clear its updates, move it to another board mapping its columns, read it and check the source board is empty | clear_item_updates, move_item_to_board (columns_mapping), items |
| TC-ITEMS-030 | One request with an item that does not exist to every operation, and `items` with an invalid token | error outcome of every operation |

What the flows showed about the API:
- Without `newest_first`, `items` returns the items in the order of the board (B, A, C), so `before_at` and `after_at` work.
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
