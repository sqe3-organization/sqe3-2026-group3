# Items - material for the final presentation

Feature: Items of the monday.com GraphQL API (version 2025-04). Owner: Santiago Saavedra, Group 3.
This page puts together the numbers, images and findings of Labs 2 to 7, with links to where each one is measured.

## 1. What was tested

| Operation | Positive | Negative | Boundary | E2E | Performance |
|---|---|---|---|---|---|
| `create_item` | TC-ITEMS-001, 003, 004, 005 | 009, 010, 011, 012, 013, 014 | 006, 007, 008 | 016, 027, 028, 029 | PERF-ITEMS-02 |
| `items` | 002 | 015 | - | 016, 027, 028, 029, 030 | PERF-ITEMS-01, Jest reads |
| `change_simple_column_value` (name) | 017 | 020, 021, 025 | 018, 019 | 016, 028 | PERF-ITEMS-03 |
| `delete_item` | 022, 023 | 024 | - | 016, 027 | PERF-ITEMS-04 |
| `archive_item` | 026 | 030 | - | 028 | - |
| `duplicate_item`, `move_item_to_group`, `move_item_to_board`, `clear_item_updates` | - | 030 | - | 027, 029 | - |

## 2. Where the tests are

| Layer | Path | Size |
|---|---|---|
| Postman (Labs 2 to 4) | `postman/collections/items` | 40 requests (TC-ITEMS-001 to 026, board setup and cleanup), plus 7 in `Performance` (PR #10) |
| Jest regression (Labs 3 to 6) | `jest-tests/tests/items` | 54 tests in 5 files: positive, negative, boundary, e2e, e2e-flows |
| Jest unit (Lab 5) | `jest-tests/main/__tests__/items-api.test.js`, `groups-api.test.js` | 21 tests, 100 % of `items-api.js` and `groups-api.js` |
| Jest performance (Lab 7) | `jest-tests/tests/performance/items-queries.test.js` | 3 reads of growing size |
| Postman load (Lab 7) | `postman/collections/items/Performance` | Setup, Load (4 requests per virtual user), Teardown |

The architecture of the framework (layers, Singleton, logger) is in `jest-tests/docs/diagrams/architecture.png` and
`jest-tests/docs/FRAMEWORK.md`.

## 3. Metrics

| Metric | Value | Source |
|---|---|---|
| API coverage of Items | 15.4 % before Lab 6, 95.8 % after (operations 9/9, parameters 29/30, values 12/12, outcomes 18/18, fields 162/171) | `jest-tests/tests/items/README.md`, API coverage |
| Regression run | 54 passed (run `2026-12-12-02-27-19`); sequential 309.7 s, 3 workers 129.7 s (58 % less) | Items README, Parallel execution |
| Known defects in the API | 4 open (BUG-ITEMS-01 to 04), 3 of them as `test.failing` | `docs/items/defect-report.md` |
| Load without throttling | 1 VU: 107 requests per minute, p95 769 ms, 0 % failed | `docs/items/lab7-load-results-2026-12-12.md` |
| Where the account limit starts | 5 VU: 429 after ~48 s; 10 VU: after ~23 s (85.7 % failed) | same |
| Reads under load (Jest) | `itemById` p95 223 ms, `itemDetails` 311 ms, page of 25 items 1,026 ms, 0 % errors | Items README, Performance |
| Local app against cloud | 227.5 rps and 5 ms locally, 39.7 rps and 219 ms against DummyJSON | `docs/items/lab7-load-comparison.md` |

## 4. Images

Throughput and response time of the Items load runs (Postman CLI, 2026-12-12). When the line of time falls to ~100 ms and
the throughput jumps, monday.com is answering 429 `COMPLEXITY_BUDGET_EXHAUSTED`:

![Items load runs](images/items-load-runs.png)

Other images for the slides: `jest-tests/docs/diagrams/architecture.png` (layers of the framework), `structure.png` (folders),
`singleton.png` (request manager), and the HTML reports of a run (`jest-tests/reports/test-report-<run id>.html`,
`log-report-<run id>.html`).

## 5. Defects found

| Id | In one line | Severity |
|---|---|---|
| BUG-ITEMS-01 | `create_item` removes `<test>` from the name and answers success | Medium |
| BUG-ITEMS-02 | Renaming a deleted item answers success with the new name | Medium (priority High) |
| BUG-ITEMS-03 | Renaming to 256 characters keeps the old name without an error | Medium |
| BUG-ITEMS-04 | `clear_item_updates` of an item that does not exist answers "Internal server error" | Low |

Steps, requests and answers of each one: `docs/items/defect-report.md`. Three defects of our own framework were found and fixed
on the way (fail fast exit code, order of `items`, auth of the Load folder in the CLI).

## 6. Discussion

- **Most defects are silent successes.** Three of the four defects answer status 200 with data. A test that only checks the
  status would pass them; they were found because every test reads the item again after the change (data integrity) and
  checks the exact name.
- **The schema check of the framework and the Items schemas catch different things.** The GraphQL schema says which fields and
  types can come back; the Items JSON schemas add the rules of the business (ids of digits, a name that is not empty, a known
  state, no `errors` next to the data).
- **Coverage measured, not guessed.** Measuring the API coverage showed that the first tests used 5 of 9 operations and 7.6 %
  of the response fields; the E2E flows of Lab 6 took it to 95.8 % and found BUG-ITEMS-04 and the real order of `items`.
- **The limit of the account is the bottleneck.** Under load the time of a request stays at 450-500 ms; what changes is that
  monday.com starts answering 429 when the budget of the minute is spent. The tests have to count the 429 (retries 0) instead
  of hiding them, and the regression has to space its requests (4 s between tests, budget retry in the client).
- **Local against cloud.** The local app shows what the tools can do (227 rps); the cloud shows what the service allows. Both
  numbers are needed to tell a slow test from a slow or limited service.

## 7. Notes for the retrospective

- Went well: one board per test file (no collisions in parallel), datasets for the name limits, `test.failing` for known
  defects, the run summary that compares with the last runs.
- To improve: the work stayed in branches for a while (Lab 6 feedback "off branch"), the schemas of rename, delete, archive and list came late (Lab 7),
  and the CI token belonged to an account that lost write access, so the scheduled runs were red until it was replaced.
- For the next project: agree on the folder of the shared docs and on the token of CI from the first week, and add the load
  tests to CI from the start with a small fixed load.
