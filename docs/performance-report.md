# Performance Report

## 1. Goal
Find the main bottleneck of the Qaryati API under load, apply an improvement based
on evidence, and compare the results before and after.

## 2. Test environment
- All components ran on a single Windows development machine with Docker. The load
  generator (k6 in a container) shared the same machine as the API and database.
- API: NestJS on Node 24. Database: MySQL 8.0.46.
- Dataset: about 5,000 villages (`SEED_BULK=5000`).
- The rate limit was raised (`THROTTLE_LIMIT=1000000`) so it would not affect results.

## 3. Scenarios
| Scenario | Script | Load profile | Requests |
|---|---|---|---|
| Read-heavy | `backend/load-tests/read.js` | 0 to 20 users (30s), to 50 users (1m), to 0 (30s) | Village list, village search, village details |
| Authenticated write | `backend/load-tests/write.js` | 0 to 10 users (30s), to 20 users (1m), to 0 (30s) | `PATCH /api/v1/villages/:id` with JWT, transaction and audit log |

Each virtual user waits 0.5 seconds between iterations. Each result below comes
from one run.

## 4. Baseline (no list index, cache off)
| Request | Average (ms) | p95 (ms) |
|---|---|---|
| All reads | 170.17 | 441.22 |
| search | 224.27 | 476.97 |
| list | 194.15 | 453.07 |
| details | 92.08 | 294.11 |

Throughput: 77.68 requests/s. Error rate: 0%.

All thresholds passed (p95 < 500 ms), but list and search were close to the limit.

## 5. Bottleneck and root cause
List and search were the slowest requests. `EXPLAIN` on the list query showed why:

```sql
EXPLAIN SELECT * FROM villages
WHERE deleted_at IS NULL ORDER BY name_ar, id LIMIT 20;
```

| | type | key | rows (estimate) | Extra |
|---|---|---|---|---|
| Before | ALL | NULL | 5082 | Using where; Using filesort |
| After | ref | idx_villages_active_name | 2541 | Using index condition |

MySQL read the whole table and sorted it for every page, because no index matched
the filter and the sort order.

## 6. Optimization 1: composite index
Migration `1796500000000-AddVillageListIndex` adds an index on
`villages (deleted_at, name_ar)`.

| Metric (cache off) | Before | After | Change |
|---|---|---|---|
| Average (ms) | 170.17 | 67.74 | -60% |
| p95 (ms) | 441.22 | 191.50 | -57% |
| Throughput (requests/s) | 77.68 | 111.27 | +43% |
| Error rate | 0% | 0% | |
| list p95 (ms) | 453.07 | 152.02 | -66% |
| search p95 (ms) | 476.97 | 234.51 | -51% |
| details p95 (ms) | 294.11 | 117.81 | -60% |

Village details uses the primary key and did not need the new index. It most likely
improved because the database was less busy with list and search queries.

## 7. Optimization 2: response cache
The public read endpoints are cached in memory for 60 seconds, and any write
clears the cache. It is controlled by `CACHE_ENABLED`.

| Metric | Index only | Index and cache | Change |
|---|---|---|---|
| Average (ms) | 67.74 | 24.98 | -63% |
| p95 (ms) | 191.50 | 57.70 | -70% |
| Throughput (requests/s) | 111.27 | 136.12 | +22% |
| Error rate | 0% | 0% | |
| list p95 (ms) | 152.02 | 63.20 | -58% |
| search p95 (ms) | 234.51 | 62.31 | -73% |
| details p95 (ms) | 117.81 | 42.03 | -64% |

## 8. Overall read result
| Metric | Baseline | Final | Change |
|---|---|---|---|
| Average (ms) | 170.17 | 24.98 | -85% |
| p95 (ms) | 441.22 | 57.70 | -87% |
| Throughput (requests/s) | 77.68 | 136.12 | +75% |
| Error rate | 0% | 0% | |

## 9. Write scenario (cache off)
| Metric | Before index | After index |
|---|---|---|
| Average (ms) | 89.48 | 97.08 |
| Median (ms) | 79.70 | 76.73 |
| p95 (ms) | 160.05 | 194.69 |
| Maximum (ms) | 619.56 | 4010 |
| Throughput (requests/s) | 18.83 | 18.54 |
| Error rate | 0% | 0% |

The median stayed about the same while the average, p95 and maximum were higher in
the second run, which also had a short stall near its start. The test changes only
`description`, which is not part of the new index, so the index is unlikely to be
the cause. The write test was not repeated, so the cause is not confirmed.

## 10. Limitations
- One run per configuration on a shared development machine, so small differences
  are not significant.
- The read test requests a limited set of pages, search terms and villages, so many
  requests hit the cache. The hit rate was not measured.
- The read test ran without concurrent writes. Because each write clears the cache,
  the benefit under mixed traffic will be lower.
- The users wait between requests, so throughput depends partly on the load profile
  and is not the maximum capacity of the system.

## 11. Future work
- Search uses `LIKE '%term%'`, which cannot use a normal index. A full-text index
  suitable for Arabic is a candidate if search becomes the bottleneck.
- Use a shared cache such as Redis if the API runs on more than one instance.
- Run a mixed read and write scenario and repeat each test several times.

## 12. How to reproduce
Set `THROTTLE_LIMIT=1000000` and `CACHE_ENABLED` to `false` or `true` in `.env`,
then run from the `backend` folder:

```powershell
docker compose up -d --build
docker compose exec -e SEED_BULK=5000 backend npm run seed
docker run --rm -v "${PWD}/load-tests:/scripts" -e BASE_URL=http://host.docker.internal:3000 grafana/k6 run /scripts/read.js
docker run --rm -v "${PWD}/load-tests:/scripts" -e BASE_URL=http://host.docker.internal:3000 -e ADMIN_USERNAME=admin -e ADMIN_PASSWORD="<password>" grafana/k6 run /scripts/write.js
```