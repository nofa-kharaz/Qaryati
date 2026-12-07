# Qaryati API – Performance Testing Report

## 1. Objective

The objective of performance testing is to evaluate the Qaryati backend under read-heavy and authenticated write workloads, identify potential performance bottlenecks, and measure the impact of caching on API response times.

## 2. Testing Environment

- Testing Tool: Grafana k6
- Backend: NestJS
- Database: MySQL
- ORM: TypeORM
- Test Database: qaryati_seed_test
- Dataset: 20 villages
- Server: http://localhost:3001
- Testing Date: December 7, 2026

## 3. Testing Scenarios

### 3.1 Read-Heavy Scenario

This scenario evaluates the performance of frequently accessed village and population endpoints.

- GET /api/v1/villages
- GET /api/v1/villages/1/population
- Virtual Users: 3
- Duration: 30 seconds
- Sleep Time: 3 seconds per iteration
- Total Requests: 60 per test

The same scenario was executed twice, once with caching disabled and once with caching enabled.

### 3.2 Authenticated Write Scenario

This scenario evaluates authenticated population record creation.

- POST /api/v1/villages/1/population
- Authentication: JWT Bearer Token
- Virtual Users: 1
- Iterations: 10
- Sleep Time: 1 second per iteration
- Total Requests: 10
- Expected HTTP Status: 201 Created

The authentication token is supplied through an environment variable rather than being hardcoded in the testing script.

## 4. Before and After Caching Results

| Metric | Before Caching | After Caching |
|---|---:|---:|
| Average Response Time | 6.278 ms | 2.809 ms |
| P95 Latency | 11.716 ms | 6.265 ms |
| Maximum Response Time | 50.135 ms | 13.355 ms |
| Throughput | 1.988 req/s | 1.994 req/s |
| Total Requests | 60 | 60 |
| Successful Requests | 60 | 60 |
| Success Rate | 100% | 100% |
| Error Rate | 0% | 0% |

## 5. Bottleneck Analysis

Repeated read requests to the villages and population endpoints were identified as a potential performance bottleneck because they require repeated database access and response processing.

Without caching, repeated requests may introduce unnecessary database queries and increase response latency.

The observed reduction in response times after enabling caching supports this explanation. However, detailed database and application profiling would be required to identify the exact bottleneck conclusively.

## 6. Optimization and Performance Improvements

Caching was enabled to reduce repeated database access and response processing by reusing previously retrieved responses.

The caching mechanism was verified using the following HTTP response headers:

- X-Cache: MISS — The requested response was not available in the cache.
- X-Cache: HIT — The requested response was retrieved from the cache.

The measured performance improvements were:

- Average response time decreased by approximately 55.3%.
- P95 latency decreased by approximately 46.5%.
- Maximum response time decreased by approximately 73.4%.
- Both tests maintained a 100% success rate.
- Both tests maintained a 0% error rate.

Throughput remained approximately two requests per second because the testing script included a three-second sleep interval.

## 7. Authenticated Write Test Results

| Metric | Result |
|---|---:|
| Virtual Users | 1 |
| Total Requests | 10 |
| Successful Requests | 10 |
| Average Response Time | 50.51 ms |
| Minimum Response Time | 22.82 ms |
| Median Response Time | 58.73 ms |
| P95 Latency | 68.39 ms |
| Maximum Response Time | 68.83 ms |
| Throughput | 0.948 req/s |
| Success Rate | 100% |
| Error Rate | 0% |
| Execution Duration | 10.5 seconds |

All ten authenticated requests successfully created population records and returned HTTP status 201.

The temporary population records were removed from the isolated test database after testing to preserve the original population dataset.

## 8. API Documentation

The Qaryati API documentation was published using Apidog and contains 74 API endpoints.

Public API Documentation:

https://5byyctrzl3.apidog.io

The public documentation link was tested without requiring an account or team invitation.

GitHub Repository:

https://github.com/nofa-kharaz/Qaryati

## 9. Testing Files

The following files are included in the performance directory:

- read-heavy.js — Read-heavy testing script.
- write-heavy.js — Authenticated write testing script.
- before-cache.json — Performance results with caching disabled.
- after-cache.json — Performance results with caching enabled.
- write-results.json — Authenticated write performance results.
- README.md — Performance testing report.

## 10. Limitations

Performance testing was conducted locally using a dataset of 20 villages and a light workload.

Throughput was limited by the configured sleep intervals. Therefore, the measured throughput does not represent the maximum capacity of the system.

The before-and-after comparison evaluates the effect of caching on read operations. It does not independently measure database indexing improvements or write performance optimization.

The authenticated write results represent the latest successful test execution. Further testing with larger datasets, repeated measurements, and higher concurrency is recommended to evaluate scalability and performance consistency.

## 11. Conclusion

The performance testing results demonstrate that caching improved API response times under the tested workload.

The average response time decreased by approximately 55.3%, while p95 latency decreased by approximately 46.5%.

The authenticated write scenario also completed successfully, with all ten requests returning the expected HTTP status.

All reported tests achieved a 100% success rate and a 0% error rate, demonstrating reliable API operation under the tested conditions.