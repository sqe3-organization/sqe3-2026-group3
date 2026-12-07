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
