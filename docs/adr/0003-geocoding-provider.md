# ADR 0003: External geocoding behind a provider interface

- Status: Accepted
- Recorded: 2026-12-05

## Context
Village coordinates can be looked up in an external service. External services can be slow, fail, limit request rates or be replaced.

## Decision
- Use OpenStreetMap Nominatim behind a `GeocodingProvider` interface.
- Time out after 5 seconds.
- Retry once, only for network errors, timeouts and 5xx responses.
- Do not retry 4xx or 429: the same request would fail again or break the provider's limits.
- Keep at least 1.1 seconds between outgoing requests and limit our geocoding endpoints to 10 requests per minute.
- Cache successful results for 24 hours (at most 100 entries).
- Never write coordinates automatically. An admin or editor applies a suggestion, and existing coordinates are replaced only with `overwrite=true`. The source of the applied result is audited.

## Alternatives considered
- **Commercial geocoding API:** needs a key and billing.
- **Calling the provider directly from the service:** harder to test and to replace.
- **Retrying several times:** longer waits and more load on a failing provider.

## Consequences
- Tests use a fake provider and do not need the network.
- Another provider can be added without changing the controllers.
- When the provider is down, geocoding returns an error; the rest of the API keeps working.
- Spacing and cache are per process and would need sharing across several instances.