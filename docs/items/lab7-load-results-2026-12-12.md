# Lab 7 load results - Items - 2026-12-12 (Postman CLI 1.94.0, local runner)

Collection: `postman/collections/items/Performance/Load` (PERF-ITEMS-01 read, 02 create, 03 rename, 04 delete, in a loop per virtual user).
Board created by `Performance/Setup` (`AT - Items performance`, one item to read) and deleted by `Performance/Teardown` after the runs.
Account: monday.com trial (1,000,000 complexity points per minute). Runs between 08:11 and 08:24 UTC (02:11 to 02:24 in Mexico City),
one after the other with a pause of at least 70 s so each run starts with a full budget.

| Run | Target | Load | Requests | rps | avg ms | p95 ms | p99 ms | Failed % | 429 |
|---|---|---|---|---|---|---|---|---|---|
| items-fixed-1 | monday E2E items | fixed 1 VU 1 min | 107 | 1.8 | 488 | 769 | 860 | 0 | no |
| items-fixed-5 | monday E2E items | fixed 5 VU 2 min | 1698 | 13.9 | 298 | 732 | 893 | 46.8 | yes, 795 of 1698, after ~48 s and again after ~108 s |
| items-ramp-10 | monday E2E items | ramp 1-10 VU 2 min | 3576 | 29.3 | 184 | 651 | 829 | 77.0 | yes, 2755 of 3576, from ~87 s (10 VU) to the end |
| items-spike-20 | monday E2E items | spike 2-20 VU 2 min | 871 | 7.1 | 475 | 776 | 1020 | 0 | no |
| items-fixed-10 | monday E2E items | fixed 10 VU 1 min | 3233 | 53.0 | 150 | 565 | 768 | 85.7 | yes, 2770 of 3233, after ~23 s (COMPLEXITY_BUDGET_EXHAUSTED, retry_in_seconds 20-21) |

Failed % is the share of requests with a failed assertion (status 200 and no `errors`). Every failed assertion seen in the runs
was a 429 with `COMPLEXITY_BUDGET_EXHAUSTED`: the requests captured with `postman collection run --verbose` while `items-fixed-10`
was throttled answered

```json
{"errors":[{"message":"Complexity budget exhausted","extensions":{"code":"COMPLEXITY_BUDGET_EXHAUSTED","retry_in_seconds":21}}]}
```

## Per request, without load (1 VU, 10 iterations)

| Request | avg ms | median ms | max ms | Response size (bytes) |
|---|---|---|---|---|
| PERF-ITEMS-01 Read an item | 173 | 171 | 229 | 175 |
| PERF-ITEMS-02 Create an item | 625 | 520 | 1267 | 157 |
| PERF-ITEMS-03 Rename the item | 401 | 403 | 434 | 159 |
| PERF-ITEMS-04 Delete the item | 677 | 682 | 797 | 122 |

The four answers are about the same size, so the difference in time comes from the work of each mutation, not from the data that comes back.

## What the numbers say

- With 1 VU the flow never reaches the budget: 107 requests in a minute, p95 769 ms.
- With 5 VU the account spends its budget in ~48 s. From there monday.com answers 429 in ~95 ms until the minute ends,
  then the next minute starts clean (second throttled window at ~108 s). That is why the average goes down (298 ms) while the
  p95 stays the same: the throttled answers are fast because monday.com does not do the work.
- In the ramp up the throttling starts when the 10 VU are reached (~29 rps) and does not stop, because 10 VU spend a full minute
  of budget in less than a minute.
- The spike has no 429: the peak of 20 VU lasts a few seconds and the budget is counted per minute, so a short peak fits in it.
- Times without throttling stay between 450 and 500 ms per request for every load, so monday.com does not get slower with more users;
  the limit of the account is what stops the load.

## Compared with the runs of 2026-12-09 (Postman desktop, Collection Runner)

| Load | Desktop 2026-12-09 | CLI 2026-12-12 |
|---|---|---|
| Fixed 5 VU 2 min | 1,713 requests, 47.9 % failed | 1,698 requests, 46.8 % failed |
| Ramp up 1-10 VU 2 min | 3,638 requests, 77.2 % failed | 3,576 requests, 77.0 % failed |
| Spike 2-20 VU 2 min | 820 requests, 0 % failed | 871 requests, 0 % failed |

The CLI and the desktop runner give the same picture, so the results do not depend on the tool.

## How to repeat it

From the repository root, Windows cmd. `TOKEN_FILE` is a JSON file outside the repository with `[{ "API_TOKEN": "..." }]`
(performance runs do not read the Postman Vault).

```bat
postman collection run postman\collections\items -i Setup -e postman\environments\monday.environment.yaml -d TOKEN_FILE
rem copy monday.environment.yaml outside Git and add PERF_BOARD_ID and PERF_SEED_ITEM_ID from the Setup output (ENV_COPY)
postman performance run postman\collections\items\Performance\Load -e ENV_COPY --data-file TOKEN_FILE --load-profile fixed --peak-vu 1 --duration 1 --output ndjson > items-fixed-1.ndjson
postman performance run postman\collections\items\Performance\Load -e ENV_COPY --data-file TOKEN_FILE --load-profile fixed --peak-vu 5 --duration 2 --output ndjson > items-fixed-5.ndjson
postman performance run postman\collections\items\Performance\Load -e ENV_COPY --data-file TOKEN_FILE --load-profile ramp-up --base-vu 1 --peak-vu 10 --duration 2 --output ndjson > items-ramp-10.ndjson
postman performance run postman\collections\items\Performance\Load -e ENV_COPY --data-file TOKEN_FILE --load-profile spike --base-vu 2 --peak-vu 20 --duration 2 --output ndjson > items-spike-20.ndjson
postman performance run postman\collections\items\Performance\Load -e ENV_COPY --data-file TOKEN_FILE --load-profile fixed --peak-vu 10 --duration 1 --output ndjson > items-fixed-10.ndjson
postman collection run postman\collections\items -i Teardown -e ENV_COPY -d TOKEN_FILE
```

Notes found while running it:

- `--setup-collection` and `--teardown-collection` only accept cloud collection ids (`<owner-id>-<uuid>`), so Setup and Teardown run
  with `postman collection run` before and after.
- `postman collection run` does not write the environment back, so the ids of Setup go to the copy of the environment by hand.
- A local folder run alone does not inherit the auth of the collection (every request got 401 `NOT_AUTHENTICATED`), so the
  `Load` folder now has its own API key auth with `{{API_TOKEN}}`.
- `--output <folder>` of `postman collection run` writes the request headers, Authorization included, so those files must stay out of Git.

Raw data: `docs/items/lab7-load-runs/*.ndjson` (one progress event per second and the summary at the end).
