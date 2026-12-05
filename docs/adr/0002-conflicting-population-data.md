# ADR 0002: Keep conflicting population figures and verify them

- Status: Accepted
- Recorded: 2026-12-05

## Context
Different sources can give different population figures for the same village and year. Choosing one automatically would hide information and could keep the wrong value.

## Decision
- Every population record must have a reference. One record is allowed per village, year and reference.
- Records are never overwritten by another source.
- Each record has a status: `PENDING`, `VERIFIED` or `DISPUTED`.
- Different values for the same village and year are marked `DISPUTED`.
- Only an admin can verify. Only one value per village and year can be verified.
- Changing a record's year, value or reference resets its verification.
- Trends exclude `DISPUTED` records.
- Changes are written to the audit log in the same transaction.

## Alternatives considered
- **Last write wins:** simple, but loses data and provenance.
- **Automatic source ranking:** needs trust scores that we cannot justify.
- **Average of the values:** produces a number that no source reported.

## Consequences
- Users can see that sources disagree.
- A year with an unresolved conflict is missing from trends until an admin decides.
- Verification depends on a person.
- Verification currently covers population only; other content has references and audit history but no verification status.