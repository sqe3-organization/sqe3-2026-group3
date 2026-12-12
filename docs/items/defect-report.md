# Defect report - Items (monday.com API 2025-04)

Feature: Items (`create_item`, `items`, `change_simple_column_value`, `duplicate_item`, `move_item_to_group`, `move_item_to_board`,
`clear_item_updates`, `archive_item`, `delete_item`). Owner: Santiago Saavedra.
Found with the Postman collection (`postman/collections/items`) and the Jest framework (`jest-tests/tests/items`) from Lab 2 to Lab 7.
Last check: run `2026-12-12-02-27-19` of `npm run test:items` (54 tests passed, the three known defects still present).
The request and response of each defect come from the debug log of that run (`LOG_LEVEL=debug`).

| Id | Title | Operation | Severity | Priority | Found in | Status | Test |
|---|---|---|---|---|---|---|---|
| BUG-ITEMS-01 | `<test>` is removed from the item name without a warning | `create_item` | Medium | Medium | Postman collection, PR #4 (2026-11-24) | Open | TC-ITEMS-006 |
| BUG-ITEMS-02 | A deleted item can be renamed and the answer looks like a success | `change_simple_column_value` | Medium | High | Postman collection, PR #4 (2026-11-24) | Open | TC-ITEMS-016 step 7 |
| BUG-ITEMS-03 | A 256 character name is ignored without an error | `change_simple_column_value` | Medium | Medium | Postman collection, PR #4 (2026-11-24) | Open | TC-ITEMS-019 |
| BUG-ITEMS-04 | `clear_item_updates` of an item that does not exist answers an internal server error | `clear_item_updates` | Low | Low | Jest E2E flows for the API coverage, PR #9 (2026-12-06) | Open | TC-ITEMS-030 |

Severity: High stops a main flow, Medium gives wrong data or hides a failure, Low is a wrong message.
In Jest (PR #5, 2026-11-28) BUG-ITEMS-01, 02 and 03 are written as `test.failing`, so the run passes while monday.com has the defect and the test fails the day
it is fixed (the run summary then says "check if the bug was fixed").

## BUG-ITEMS-01: `<test>` is removed from the item name without a warning

Steps:
1. Create a board (Board setup of the collection or `useTestBoard`).
2. Send `create_item` with the name `Ñandú QA #1 <test> & "quotes"`.

```json
{"query":"mutation ($board: ID!, $name: String!, $group: String, $values: JSON) { create_item(board_id: $board, item_name: $name, group_id: $group, column_values: $values) { id name } }",
 "variables":{"board":"18443892475","name":"Ñandú QA #1 <test> & \"quotes\"","values":"{}"}}
```

Expected: the item is saved with the same name, or the API answers an error that says which characters are not allowed.
Actual: status 200 and the name comes back without `<test>` (two spaces are left where it was):

```json
{"data":{"create_item":{"id":"13777007770","name":"Ñandú QA #1  & \"quotes\""}}}
```

Impact: a client that sends names with `<...>` (for example a code or a tag) loses part of the text and is never told. The `Ñ`, `ú`, `#`, `&`
and quotes are kept, so it is a sanitization of things that look like HTML tags.

## BUG-ITEMS-02: A deleted item can be renamed and the answer looks like a success

Steps:
1. Create an item and delete it with `delete_item` (the answer has its id).
2. Check that `items(ids: [id])` does not return an active item.
3. Rename it:

```json
{"query":"mutation ($board: ID!, $item: ID!, $value: String!) { change_simple_column_value(board_id: $board, item_id: $item, column_id: \"name\", value: $value) { id name } }",
 "variables":{"board":"18443892458","item":"13777001051","value":"AT - Should fail"}}
```

Expected: an error like the other operations give for an item that is gone (`InvalidItemIdException`, "Item not found").
Actual: status 200 with data and no error:

```json
{"data":{"change_simple_column_value":{"id":"13777001051","name":"AT - Should fail"}}}
```

Impact: a client cannot tell that it changed an item that was deleted, so it can report a change that nobody will see.
Priority High because it is a false success on a write.

## BUG-ITEMS-03: A 256 character name is ignored without an error

Steps:
1. Create an item (`AT - item 937750`).
2. Rename it to 256 times `A` with `change_simple_column_value` (column `name`).

Expected: an error that says the name is too long. `create_item` with 256 characters does answer an error (TC-ITEMS-008), and 255
characters are saved (TC-ITEMS-007 and 018).
Actual: status 200, no error, and the answer has the old name; the item keeps `AT - item 937750`:

```json
{"data":{"change_simple_column_value":{"id":"13777007931","name":"AT - item 937750"}}}
```

Impact: the change is lost without a message, and the same limit behaves differently in `create_item` (error) and in the rename (silent).

## BUG-ITEMS-04: `clear_item_updates` of an item that does not exist answers an internal server error

Steps: send `clear_item_updates(item_id: 1)`, an id that does not exist.

Expected: `InvalidItemIdException` with "Item not found", the same as `duplicate_item`, `move_item_to_group`, `move_item_to_board`,
`archive_item`, `delete_item` and the rename give for the same id.
Actual: HTTP 200 with a GraphQL error that reports a server failure:

```json
{"errors":[{"message":"Internal server error","path":["clear_item_updates"],
  "extensions":{"error_code":"INTERNAL_SERVER_ERROR","status_code":500,"code":"DOWNSTREAM_SERVICE_ERROR"}}],
 "data":{"clear_item_updates":null}}
```

Impact: a client error (wrong id) is reported as a server error, so a client could retry it forever or open an incident with monday.com.

## Observations that are not defects

| Observation | Where | Why it is not a defect |
|---|---|---|
| 429 `COMPLEXITY_BUDGET_EXHAUSTED` with 5 or more virtual users | Lab 7 load tests (`docs/items/lab7-load-results-2026-12-12.md`) | It is the documented limit of the trial account (1,000,000 points per minute) and the answer says when to retry (`retry_in_seconds`) |
| `items` with `page: 0` is accepted | TC-ITEMS-028 | The documentation does not say that pages start at 1 |
| `items` without `newest_first` comes sorted by id, not by position in the board | TC-ITEMS-028 step 5 | The order is not documented; the first version of our test assumed it and was fixed in Lab 6 |

## Defects of our own framework

| Id | Defect | Found in | Fix |
|---|---|---|---|
| FW-01 | When a `beforeAll` failed, the fail fast environment marked the tests as skipped, so a run with an expired token ended with exit code 0 | Lab 6, run of `npm run test:items:fail-fast` with an invalid token | Fixed in PR #7 (`6c7c062`): the tests of a failed `beforeAll` stay failed and the run exits with 1 |
| FW-02 | TC-ITEMS-028 step 5 expected the order of the board in `items` without `newest_first` | Lab 6, parallel run | Fixed in PR #9: the step checks the order by id |
| FW-03 | The Postman `Load` folder could not run alone with the Postman CLI (401 on every request), because a folder run alone does not inherit the auth of the collection | Lab 7 | The folder has its own API key auth (branch `feature/santiago-items-performance`) |
