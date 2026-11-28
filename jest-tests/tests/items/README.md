# Items tests (TC-ITEMS)

Owner: Santiago Saavedra. Feature: create, read, rename, delete and archive items.

```bash
cd jest-tests
npm run test:items
```

| File | Tests |
|---|---|
| `create-item.test.js` | TC-ITEMS-001, 003 to 014 |
| `read-item.test.js` | TC-ITEMS-002, 015 |
| `update-item.test.js` | TC-ITEMS-017 to 021, 025 |
| `delete-item.test.js` | TC-ITEMS-022 to 024, 026 |
| `item-crud-e2e.test.js` | TC-ITEMS-016 |

Name limits (007, 008, 010, 018, 019, 020) are rows of `../data/items/name-limits.json`.

Known defects, written with `test.failing`, so they pass while monday.com has the bug and fail when it is fixed:

| Id | Test | Behavior |
|---|---|---|
| BUG-ITEMS-01 | TC-ITEMS-006 | `<test>` is removed from the item name |
| BUG-ITEMS-02 | TC-ITEMS-016 step 7 | Renaming a deleted item returns data instead of an error |
| BUG-ITEMS-03 | TC-ITEMS-019 | A 256 character name is ignored without an error |
