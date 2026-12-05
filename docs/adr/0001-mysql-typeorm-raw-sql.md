# ADR 0001: MySQL with TypeORM, migrations and selected raw SQL

- Status: Accepted
- Recorded: 2026-12-05

## Context
The data is relational: a village belongs to a governorate and has many names, population records, events, landmarks and crops, several of which point to a source. We need referential integrity, transactions, and some analytical queries.

## Decision
- Use MySQL 8 as the only database.
- Use TypeORM entities and repositories for ordinary CRUD.
- Use parameterized raw SQL where it is clearer, for example population trends with `LAG` and the top-crops report.
- Change the schema only through migrations (`synchronize: false`).

## Alternatives considered
- **Document database:** flexible for incomplete data, but relationships and integrity would have to be enforced in application code.
- **Raw SQL only:** full control, but much repetitive code for CRUD.
- **ORM only:** window functions and aggregations become harder to read.

## Consequences
- Foreign keys prevent orphan records and deleting records that are still in use.
- Schema history is reviewable and repeatable on every environment.
- Incomplete data needs nullable columns and explicit handling.
- Raw SQL is not type checked and must be updated by hand when columns change.