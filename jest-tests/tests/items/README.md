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
