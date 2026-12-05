# Qaryati – Palestinian Villages Knowledge Platform

Backend REST API that collects knowledge about Palestinian villages: identity and names, geography, population history, history and heritage, and local economy. Course project for Advanced Software Engineering (Fall 2026).

## 1. Scope

**Included**
- Villages with governorate, alternative names, coordinates, area and elevation
- Neighbouring villages and nearby cities
- Population records with sources, verification and trends
- History, historical events, landmarks and heritage items
- Crops, industries and facilities
- References, audit log, users and roles
- Geocoding through an external provider

**Not included:** a web or mobile front end, file or image uploads, multi-instance deployment.

## 2. Technology choices

| Technology | Why |
|---|---|
| NestJS + TypeScript | Modules and dependency injection keep features separate (maintainability) and let tests replace dependencies (testability). Static typing catches errors early. |
| MySQL 8 | The data is relational. Foreign keys, transactions, indexes and window functions are used directly. |
| TypeORM + raw SQL | The ORM speeds up ordinary CRUD. Raw SQL is used where it is clearer, such as population trends (`LAG`) and the top-crops report. |
| class-validator | Declarative input validation; unknown fields are rejected (security). |
| JWT + bcrypt | Stateless authentication (does not need server sessions) and hashed passwords. |
| Docker Compose | The same database and runtime on every machine (development efficiency). |
| Jest, Supertest, k6 | Unit tests, integration tests against a real MySQL, and load tests. |

Scalability: the API holds no sessions. The in-memory response cache is the one component that must move to a shared store before running several instances.

## 3. Architecture

A modular monolith: one deployable application with one module per feature.

```mermaid
flowchart LR
  Client --> MW[Request logger<br/>request id]
  MW --> G[Rate limit<br/>JWT and role guards]
  G --> I[Interceptors<br/>request context, cache]
  I --> V[Validation pipes]
  V --> C[Controllers]
  C --> S[Services]
  S --> R[TypeORM / raw SQL]
  R --> DB[(MySQL 8)]
  S --> A[Audit service]
  A --> DB
  S --> P[GeocodingProvider]
  P --> N[Nominatim]
```

Errors from any layer are formatted by one global exception filter.

## 4. Running the project

Requirements: Docker Desktop. Node.js 24.9 or newer is needed only to run tests on the host.

```bash
cd backend
cp .env.example .env      # then replace every change_me value
docker compose up -d --build
docker compose exec backend npm run seed
```

Facilities, industries and neighbouring villages (run after the main seed):

```bash
docker compose exec backend npx ts-node database/seeds/seed-facilities.ts
```

- API: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api/docs`
- MySQL from the host: port `3307`

Migrations run when the container starts. The first admin is created from `ADMIN_USERNAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters) only if no admin exists.

## 5. Configuration and environments

The application loads `.env.<NODE_ENV>` first and then `.env`. Configuration is validated at start-up and the application refuses to start if required values are missing. In production, placeholder secrets and a `JWT_SECRET` shorter than 32 characters are rejected.

| Environment | Template | Notes |
|---|---|---|
| development | `.env.example` | Default in Docker Compose |
| test | `.env.test.example` | Database name must end with `_test`; it is dropped and recreated |
| production | `.env.production.example` | Intended command: `docker compose -p qaryati-prod --env-file .env.production up` (not deployed or verified) |

Real `.env` files are not committed.

## 6. REST conventions

- All resources are under `/api/v1`.
- `GET` reads, `POST` creates, `PATCH` updates partially, `DELETE` removes.
- Large lists accept `page` (starting at 0), `size` (default 10, max 100), `sortBy`, `order` and filters, and return `{ data, total, page, size, totalPages }`.
- Small per-village lists (names, population, facilities, industries, crops) are not paginated because they stay small.
- Villages are soft deleted.

### Error format

```json
{
  "statusCode": 404,
  "error": "Not Found",
  "message": "Village 99 not found",
  "path": "/api/v1/villages/99",
  "timestamp": "2026-12-05T09:00:00.000Z",
  "requestId": "..."
}
```

| Code | Meaning |
|---|---|
| 400 | Invalid input or missing referenced record |
| 401 | Missing or invalid token, or wrong credentials |
| 403 | Role not allowed |
| 404 | Not found |
| 409 | Duplicate or conflicting record, or record in use |
| 429 | Too many requests |
| 502 / 503 | External geocoding provider failed or unavailable |
| 500 | Unexpected error; details are logged, not returned |

## 7. Authentication, authorization and security

1. `POST /api/v1/auth/login` with `username` and `password` returns `accessToken`.
2. Send `Authorization: Bearer <token>`.
3. `GET /api/v1/auth/me` returns the current user. Tokens expire after `JWT_EXPIRES_SECONDS`.

| Action | Who |
|---|---|
| Read public data | Anyone |
| Create and update content | admin, editor |
| Delete content | admin |
| Verify population records | admin |
| Create users, read audit logs | admin |
| Search geocoding | Anyone |
| Suggest and apply village coordinates | admin, editor |

Other measures: password hashing with bcrypt, strict validation, parameterized queries, rate limiting (global, and 10 per minute for geocoding), CORS allow list, and database errors mapped to messages that do not expose SQL.

## 8. Data provenance and data quality

- References describe sources. Population records, names, history, events, landmarks and heritage items can point to a reference.
- Content changes are written to the audit log with the acting user.
- Conflicting population figures for the same village and year are all kept and marked `DISPUTED`; nothing is overwritten. An admin verifies the correct one. Changing a record resets its verification.
- Trends exclude `DISPUTED` records.
- Incomplete data is allowed: unknown fields stay empty instead of being guessed. For example, no source was found for industries in Battir or for the 2007 population of Sebastia.
- Geocoding never overwrites existing coordinates unless `overwrite=true`.

Current limitations: verification exists for population records only. Facilities, industries and neighbouring villages added by the seed keep their source as text in `description`, not as a reference link; crops of a village and nearby cities have no source link. Some of these sources are undated, and the Sebastia profile reflects 2012-2013. Some facility names are descriptions rather than official names. Seed population figures come from Wikipedia pages citing PCBS censuses and stay `PENDING` until checked against the original.

## 9. External API design

Geocoding uses OpenStreetMap Nominatim behind a `GeocodingProvider` interface, so the provider can be replaced or faked in tests.

- Timeout: 5 seconds (configurable)
- Retry: once, only for network errors, timeouts and 5xx. No retry for 4xx or 429, because repeating would not help or would break the provider's limits.
- Spacing: at least 1.1 seconds between outgoing requests
- Cache: successful results for 24 hours, at most 100 entries

## 10. Response caching

Public `GET` responses are cached in memory for 60 seconds (`X-Cache: HIT` or `MISS`). Any write clears the cache. Authentication, users, audit logs and geocoding are not handled by this cache because they are private or have their own rules. Set `CACHE_ENABLED=false` to disable it.

## 11. Logging

Each request gets an `X-Request-Id`. The log records the id, method, URL, status and duration. Server errors are logged with the same id and a stack trace. Request bodies, passwords and tokens are not logged by the request logger.

## 12. Testing

```bash
cd backend
npm install
npm test               # unit tests
cp .env.test.example .env.test   # DB_HOST=localhost, DB_PORT=3307
npm run test:e2e       # integration tests, needs the database container
```

Unit tests sit next to the source files (`*.spec.ts`). Integration tests are in `backend/test`.

## 13. Performance summary

Read scenario, up to 50 virtual users:

| Stage | Average (ms) | p95 (ms) | Requests/s | Errors |
|---|---|---|---|---|
| Baseline | 170.17 | 441.22 | 77.68 | 0% |
| With index | 67.74 | 191.50 | 111.27 | 0% |
| With index and cache | 24.98 | 57.70 | 136.12 | 0% |

Method, bottleneck, write results and limitations: [docs/performance-report.md](docs/performance-report.md).

## 14. Further documentation

- [Database schema](docs/database-schema.md)
- [Architecture decision records](docs/adr/)
- [ERD](Qaryati-ERD.drawio)