# Lab 7 - Comparison of the load results (Items)

Data used:

| Source | Who | Date | What |
|---|---|---|---|
| `docs/items/lab7-load-results-2026-12-12.md` | Santiago (Items) | 2026-12-12 | Postman CLI, E2E flow of Items (read, create, rename, delete) |
| Results of Samuel (column values) | Samuel Achi | 2026-12-10 | Postman CLI, E2E flow of column values, read only monday queries, DummyJSON cloud and the local copy |
| Per request runs and local vs cloud runs | Santiago | 2026-12-12 | `postman collection run -n 10/20` and `postman performance run` against `postman/local-app` and DummyJSON (`docs/items/lab7-load-runs/prod-*.ndjson`) |
| `npm run test:performance:items` | Santiago | 2026-12-12 | Jest, three Items reads of growing size (`jest-tests/tests/items/README.md`, section Performance) |

All the monday.com runs use the same API version (2025-04), the same kind of account (trial, 1,000,000 complexity points
per minute) and the same machine, so the differences come from what each flow sends.

## 1. Items against column values (same API, same loads)

| Load | Items: requests | Items: failed % | Column values: requests | Column values: failed % | Read only queries (Samuel) |
|---|---|---|---|---|---|
| Fixed 1 VU 1 min | 107 | 0 | 167 | 73.7 (429 after ~27 s) | 162 requests, 0.6 % (1 ECONNRESET) |
| Fixed 5 VU 2 min | 1,698 | 46.8 | 2,977 | 97.4 | 2,327 requests, 0 % |
| Ramp up 1-10 VU 2 min | 3,576 | 77.0 | 3,769 | 98.0 | - |
| Spike 2-20 VU 2 min | 871 | 0 | 1,981 | 97.1 | 1,789 requests, 0 % |

| Load | Items avg / p95 ms | Column values avg / p95 ms |
|---|---|---|
| Fixed 1 VU | 488 / 769 | 281 / 812 |
| Fixed 5 VU | 298 / 732 | 182 / 205 |
| Ramp up 1-10 VU | 184 / 651 | 188 / 229 |
| Spike 2-20 VU | 475 / 776 | 211 / 329 |

![Items load runs: throughput and response time every 5 s](images/items-load-runs.png)

Similarities:
- Both flows hit the same wall: 429 with `COMPLEXITY_BUDGET_EXHAUSTED` and `retry_in_seconds`. The answer comes back in ~100 ms
  because monday.com does not run the query, so the average falls when the 429 start (in the chart, the time line drops to
  ~100 ms and the throughput jumps to ~75 rps).
- The time of a request that is not throttled does not grow with more users (Items: 450 to 500 ms in every load).
  monday.com does not get slower; the account runs out of budget.
- The read only queries of Samuel never got a 429, even with 20 virtual users: reads are cheap in complexity points.

Differences and why:
- **Column values is throttled with 1 user, Items is not.** Each column values iteration updates three columns (status, date
  and text) in one `change_multiple_column_values` and reads the three back, while Items only writes and reads the name. Most
  likely each column values iteration costs more complexity points, so with 1 user its budget ran out after ~27 s, while the
  Items flow fits a whole minute with 1 user and is throttled only from 5 users.
- **The spike.** Items had no failures in the spike and column values had 97 %. With 2 base users Items stays under the budget,
  so the 20 users of the peak (a few seconds) fit in what is left. Column values was already over the budget with 2 users,
  so everything after the first seconds was a 429.
- **Low p95 of column values (205-329 ms) against Items (651-776 ms).** With 97 % of answers being fast 429, the p95 of column
  values measures the throttled answers. The Items p95 still measures real work because more than half of its requests passed.
  A low p95 with a high error rate is not a good result.

## 2. Which tests take the longest, compared with the amount of data

Items, one request at a time (1 VU, 10 iterations, Postman CLI):

| Request | Size of the answer (bytes) | avg ms |
|---|---|---|
| PERF-ITEMS-01 Read an item | 175 | 173 |
| PERF-ITEMS-03 Rename the item | 159 | 401 |
| PERF-ITEMS-02 Create an item | 157 | 625 |
| PERF-ITEMS-04 Delete the item | 122 | 677 |

Items reads of growing size (Jest, 30 requests per read, 3 at a time):

| Read | Size of the answer (bytes) | avg ms | p95 ms |
|---|---|---|---|
| itemById | 156 | 180 | 223 |
| itemDetails | 827 | 241 | 311 |
| boardItemsPage (25 full items) | 14,929 | 769 | 1,026 |

Products, one request at a time (20 iterations per request, `postman collection run`):

| Request | Local: size | Local: avg ms | DummyJSON cloud: size (gzip) | DummyJSON cloud: avg ms |
|---|---|---|---|---|
| 10 products | 15,505 | 2 | 3,326 | 203 |
| 100 products | 152,073 | 3 | 23,461 | 217 |
| all the products (194) | 306,438 | 4 | 43,801 | 231 |

What it shows:
- The slowest Items requests are the writes (delete 677 ms, create 625 ms) and they return the least data (122-157 bytes).
  Their time is the work of the write (store the item, update the board, the activity log), not the transfer.
- Among the reads the amount of data does matter: the page of 25 full items is ~100 times bigger than `itemById` and takes
  ~4 times as long, because monday.com has to read every field and column of 25 items.
- For the products the size matters very little: 20 times more data adds 2 ms locally and 28 ms in the cloud. DummyJSON sends
  gzip (the cloud sizes are 5 to 7 times smaller than the local ones, which are plain JSON), and most of the cloud time is the
  trip over the internet, not the data.

## 3. Local application against cloud application

| Run | Target | Load | Requests | rps | avg ms | p95 ms | Failed % | 429 |
|---|---|---|---|---|---|---|---|---|
| prod-local-fixed-10 (Santiago, 12-12) | local app (`node postman/local-app/server.js`) | fixed 10 VU 1 min | 13,877 | 227.5 | 5 | 12 | 0 | no |
| prod-cloud-fixed-10 (Santiago, 12-12) | DummyJSON | fixed 10 VU 1 min | 2,419 | 39.7 | 219 | 338 | 0 | no |
| local-fixed-10 (Samuel, 12-10) | local app | fixed 10 VU 1 min | 14,312 | 234.6 | 5 | 13 | 0 | no |
| cloud-fixed-10 (Samuel, 12-10) | DummyJSON | fixed 10 VU 1 min | 3,027 | 50.5 | 174 | 223 | 11.2 | yes |
| local-limit-10 (Samuel, 12-10) | local app with RATE_LIMIT=20 | fixed 10 VU 1 min | 8,834 | 144.8 | 4 | 10 | 86.7 | yes (own limiter) |

Similarities: the same collection, the same data (the local app downloads the products of DummyJSON) and the same answers,
and two different computers give almost the same local numbers two days apart (227.5 and 234.6 rps), so the local result is stable.

Differences and why:
- **About 6 times more throughput locally, and 40 times less time per request.** Locally a request never leaves the computer
  (no DNS, no TLS, no internet trip) and the server only slices an array in memory. In the cloud every request pays ~200 ms of
  network and passes through the proxies and the limits of a public service.
- **The 429.** The local app answers 429 only when we turn on its limiter (`RATE_LIMIT=20`), and then 86.7 % fails because the
  limit is per second. DummyJSON answered 429 to 11.2 % of Samuel's run but to nothing in mine, with the same load: the limit of
  a public service depends on how busy it is and on the IP, so the cloud result changes from day to day and the local one does not.
- **What each one measures.** The local app measures the load generator and the collection (useful to check the test itself);
  the cloud measures the real service. monday.com behaves like a stricter cloud service: its limit is a budget per minute and
  per account, so it shows up with far fewer requests (~14 rps of the Items flow) than DummyJSON (~40-50 rps without problems).

## Other teams

The results of the other teams were not shared in the repository at the time of writing. They go in a new row of the tables
of sections 1 and 3, with the same columns (requests, rps, avg, p95, failed %, 429).
