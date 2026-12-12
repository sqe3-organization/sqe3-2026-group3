# sqe3-2026-group3

## Team:
- Anthoaned.Zavala0724@jala.edu (UTC-3) / Confirmar si es correcto 
- Esteban.Herrera0125@jala.edu (UTC-5) / Confirmar si es correcto
- Samuel.Achi0125@jala.edu (UTC-4)
- Santiago.Saavedra0125@jala.edu (UTC-6) / Confirmar si es correcto
- Gianluca.Barreyro0125@jala.edu (UTC-3)

## Frameworks
- `jest-tests/`: API test framework in code (Jest + axios). See [jest-tests/docs/FRAMEWORK.md](jest-tests/docs/FRAMEWORK.md).
- `api-tests/`: first version in code (axios + Mocha + Chai) and Newman runs (Lab 3).
- `postman/`: Postman collections and environments (Lab 2).

## Features
| Feature | Owner | Postman | Jest |
|---|---|---|---|
| Column values | Samuel Achi | `postman/collections/column-values` | `jest-tests/tests/column-values` |
| Items | Santiago Saavedra | `postman/collections/items` | `jest-tests/tests/items` ([README](jest-tests/tests/items/README.md)) |

### Items
Tests of `create_item`, `items`, `change_simple_column_value`, `duplicate_item`, `move_item_to_group`, `move_item_to_board`,
`clear_item_updates`, `archive_item` and `delete_item` (TC-ITEMS-001 to 030, PERF-ITEMS-01 to 04).

```bash
cd jest-tests
cp .env.example .env              # and put your MONDAY_TOKEN
npm ci
npm run test:items                # regression of Items
npm run test:items:fail-fast      # stops at the first failure
```

- Postman: import `postman/collections/items` (Local View) with the environment `postman/environments/monday.environment.yaml`.
  The folder `Performance` has the load tests (Setup, Load, Teardown).
- Every run writes the HTML report, the JUnit file, the summary and the API coverage of Items in `jest-tests/reports/`.
- CI: the job `monday` of `.github/workflows/jest-tests.yml` runs the Items feature every Thursday at 09:00 (Bolivia),
  and any time from Actions > jest-tests > Run workflow with the suite `items`.
- Schemas, known defects and coverage: [jest-tests/tests/items/README.md](jest-tests/tests/items/README.md).
