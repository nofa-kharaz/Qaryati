# Qaryati API – Performance Testing Report

## 1. Objective

The objective of performance testing is to evaluate the Qaryati backend under read and authenticated write workloads and measure the impact of caching on API response times.

## 2. Testing Environment

- Testing Tool: Grafana k6
- Backend: NestJS
- Database: MySQL
- ORM: TypeORM
- Test Database: qaryati_seed_test
- Dataset: 20 villages
- Server: localhost:3001

## 3. Testing Scenarios

### Read-Heavy Scenario

- GET /api/v1/villages
- GET /api/v1/villages/1/population
- Virtual Users: 3
- Duration: 30 seconds
- Sleep Time: 3 seconds per iteration

### Authenticated Write-Heavy Scenario

- POST /api/v1/villages/1/population
- Authentication: JWT Bearer Token
- Virtual Users: 1
- Iterations: 10
- Sleep Time: 1 second per iteration

## 4. Before and After Caching Results

| Metric | Before Caching | After Caching |
|---|---:|---:|
| Average Response Time | 6.27 ms | 2.80 ms |
| P95 Response Time | 11.71 ms | 6.26 ms |
| Maximum Response Time | 50.13 ms | 13.35 ms |
| Throughput | 1.988 req/s | 1.994 req/s |
| Total Requests | 60 | 60 |
| Success Rate | 100% | 100% |
| Error Rate | 0% | 0% |

## 5. Performance Improvements

- Average response time decreased by 55.34%.
- P95 response time decreased by 46.54%.
- Maximum response time decreased by 73.37%.
- Both tests achieved a 100% success rate.
- Caching functionality was confirmed using the X-Cache MISS and HIT response headers.

## 6. Authenticated Write Test Results

| Metric | Result |
|---|---:|
| Total Requests | 10 |
| Successful Requests | 10 |
| Average Response Time | 25.83 ms |
| P95 Response Time | 32.86 ms |
| Maximum Response Time | 35.83 ms |
| Throughput | 0.973 req/s |
| Success Rate | 100% |
| Error Rate | 0% |

All ten population records were successfully inserted into the test database. The temporary population records were removed after testing.

## 7. API Documentation

Public API documentation is available through Apidog:

https://5byyctrzl3.apidog.io

## 8. Testing Files

- read-heavy.js
- write-heavy.js
- before-cache.json
- after-cache.json

## 9. Limitations

Testing was conducted locally using a small dataset and a light workload. Throughput was limited by the configured sleep intervals. The comparison evaluates the effect of caching on read operations rather than maximum system capacity or the independent impact of database indexing.

## 10. Conclusion

The results demonstrate that caching reduced API response times under the tested workload while maintaining a 100% success rate. Authenticated write operations were also successfully validated. Further testing with larger datasets and higher concurrency is recommended to evaluate system scalability.