# sqe3-2026-group3

## Team:
- Anthoaned.Zavala0724@jala.edu (UTC-3) / Confirmar si es correcto 
- Esteban.Herrera0125@jala.edu (UTC-5) / Confirmar si es correcto
- Samuel.Achi0125@jala.edu (UTC-4)
- Santiago.Saavedra0125@jala.edu (UTC-6) / Confirmar si es correcto
- Gianluca.Barreyro0125@jala.edu (UTC-3)

## System under test

[monday.com](https://monday.com) GraphQL API (`POST https://api.monday.com/v2`, `API-Version: 2025-04`). Every request needs a personal API token in the `Authorization` header (monday.com > Avatar > Developers > My access tokens).

| Feature | Owner | Postman | Mocha (Lab 3) | Jest framework (Lab 4) |
|---|---|---|---|---|
| Column values (`change_multiple_column_values`) | Samuel | `postman/collections/column-values` | `api-tests/test/column-values` | `jest-tests/tests/column-values` |
| Items (`create_item`, `items`, rename, `delete_item`, `archive_item`) | Santiago | `postman/collections/items` | - | `jest-tests/tests/items` |

## Tools

| Tool | Used for |
|---|---|
| Postman 12 (Native Git) | Collections, environments and manual runs |
| Newman + htmlextra | Runs the Postman exports from the terminal and writes an HTML report |
| Node.js 24 or newer, npm | Runs Newman, Mocha and Jest |
| Mocha + Chai + axios | First version of the tests in code (`api-tests/`) |
| Jest + axios + Ajv + winston | Automation framework (`jest-tests/`): singleton request manager, logger, JSON schemas, data driven tests |
| jest-html-reporters, jest-junit | HTML test report and JUnit XML of each Jest run, plus the log report of the framework |
| ESLint | Code conventions of the framework |
| GitHub Actions | CI in `.github/workflows/jest-tests.yml`: lint and unit tests on every pull request, smoke on every push to main, manual runs against monday.com |

## Repository structure

```
postman/
  collections/      Postman Native Git collections (column-values, items, fake-api-dummyjson)
  environments/     monday.com and fake API environments (no secrets)
  exports/          v2.1 exports used by Newman
api-tests/          Lab 3: Mocha tests and the Newman runner (scripts/run-postman.js)
jest-tests/         Lab 4: automation framework, see jest-tests/docs/FRAMEWORK.md
.github/workflows/  CI
```

## How to run

The token is never saved in the repository. Each project reads it from its own `.env` file (ignored by git).

### 1. Postman

1. Open Postman and choose the `sqe3-2026-group3` folder as a Git workspace, or import the files of `postman/exports/`.
2. Select the `monday.com` environment and put your token in `API_TOKEN`.
3. Run a collection with the Runner (collection > Run) in order, with a delay of 4000 ms. The `Board setup` folder creates the test board and `Board cleanup` deletes it.

### 2. Newman (Postman from the terminal)

```bash
cd api-tests
npm install
cp .env.example .env          # put your MONDAY_TOKEN
npm run postman:monday        # column values collection
npm run postman:items         # items collection
npm run postman:fake          # fake API (no token)
```

Reports: `api-tests/reports/newman-<name>.html`.

### 3. Jest framework

```bash
cd jest-tests
npm install
cp .env.example .env          # put your MONDAY_TOKEN
npm run lint                  # code conventions
npm run test:unit             # core, utils and scripts, no token, seconds
npm run test:smoke            # critical path against monday.com, about 1 minute
npm run test:items            # items regression, about 3 minutes
npm run test:column-values    # column values regression
npm run test:regression       # every feature, about 11 minutes
```

Reports of each run in `jest-tests/reports/`: `test-report-<run id>.html` (tests), `log-report-<run id>.html` (logs and response times) and `junit-<run id>.xml`. Logs in `jest-tests/logs/<run id>/`.
If a run is stopped, `npm run clean:boards -- --delete` removes the test boards it left behind.
The full guide of the framework (architecture, Singleton, logger, hooks, datasets) is in [jest-tests/docs/FRAMEWORK.md](jest-tests/docs/FRAMEWORK.md).

### 4. CI (GitHub Actions)

| Job | When | What |
|---|---|---|
| `quality` | Every pull request and push | Lint and unit tests with coverage, no token |
| `smoke` | Every push to main | Smoke tests against monday.com |
| `monday` | Manual (Actions > jest-tests > Run workflow) | Regression, smoke or one feature, one to three runs in a row |

The `smoke` and `monday` jobs need the `MONDAY_TOKEN` secret (Settings > Secrets and variables > Actions). Reports and logs are saved as artifacts of the run.

## Known defects

Expected failures in Postman and Newman. In Jest they run with `test.failing`, so they pass while monday.com keeps the defect.

| Id | Test | Behavior |
|---|---|---|
| BUG-01 | TC-COLVAL-018 | 29 Feb in a non leap year is saved |
| BUG-02 | TC-COLVAL-019 | `<test>` is removed from a text value |
| BUG-ITEMS-01 | TC-ITEMS-006 | `<test>` is removed from the item name |
| BUG-ITEMS-02 | TC-ITEMS-016 step 7 | Renaming a deleted item returns data instead of an error |
| BUG-ITEMS-03 | TC-ITEMS-019 | A 256 character name is ignored without an error |

## Video

https://jalauniv-my.sharepoint.com/:v:/g/personal/santiago_saavedra0125_jala_edu/IQA-6r-syiPuQbRz0c7CAUODAdjgxB15qzne-aGUs-twYtc?nav=eyJyZWZlcnJhbEluZm8iOnsicmVmZXJyYWxBcHAiOiJPbmVEcml2ZUZvckJ1c2luZXNzIiwicmVmZXJyYWxBcHBQbGF0Zm9ybSI6IldlYiIsInJlZmVycmFsTW9kZSI6InZpZXciLCJyZWZlcnJhbFZpZXciOiJNeUZpbGVzTGlua0NvcHkifX0&e=gUfu77
