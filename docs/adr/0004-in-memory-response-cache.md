# ADR 0004: In-memory cache for public read requests

- Status: Accepted
- Recorded: 2026-12-05

## Context
Reads are much more frequent than writes. Load testing showed high latency on village listing and search. An index was added first; caching was then measured separately (see `../performance-report.md`).

## Decision
- Cache successful responses of listed public `GET` endpoints in memory.
- Time to live: 60 seconds. Maximum: 500 entries.
- Any write request (except authentication) clears the whole cache.
- Do not cache authentication, users or audit logs: they depend on the caller or are sensitive. Geocoding has its own cache.
- `CACHE_ENABLED=false` turns it off.

## Alternatives considered
- **Redis:** shared between instances, but one more service to run for a single-instance project.
- **Clearing only affected entries:** better hit rate, but easy to get wrong because one write affects several endpoints.
- **No cache:** simplest, but slower under the measured load.

## Consequences
- With index and cache, read p95 fell from 191.50 ms (index only) to 57.70 ms.
- The measured hit rate pattern was favourable and no writes ran during the read test, so real gains may be smaller.
- Frequent writes would reduce the benefit.
- Changes made directly in the database can stay hidden for up to 60 seconds.
- With several instances, each would have its own cache; a shared store would then be required.