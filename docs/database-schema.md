# Qaryati – Database Schema

MySQL 8, `utf8mb4`. The schema is created only by the migrations in `backend/database/migrations`. The same diagram is available as `../Qaryati-ERD.drawio`.

## ERD

```mermaid
erDiagram
  governorates ||--o{ villages : contains
  villages ||--o{ village_names : has
  villages ||--o{ population_records : has
  villages ||--o| village_histories : has
  villages ||--o{ historical_events : has
  villages ||--o{ landmarks : has
  villages ||--o{ heritage_items : has
  villages ||--o{ facilities : has
  villages ||--o{ industries : has
  villages ||--o{ village_crops : grows
  crops ||--o{ village_crops : grown_in
  villages ||--o{ village_neighbors : first
  villages ||--o{ village_neighbors : second
  villages ||--o{ village_nearby_cities : near
  references ||--o{ population_records : supports
  references |o--o{ village_names : supports
  references |o--o{ village_histories : supports
  references |o--o{ historical_events : supports
  references |o--o{ landmarks : supports
  references |o--o{ heritage_items : supports
```

`users` and `audit_logs` have no foreign keys to other tables.

## Tables

`PK` primary key, `FK` foreign key, `UQ` unique, `?` nullable.

| Table | Columns | Notes |
|---|---|---|
| governorates | id PK, name_ar UQ, name_en? | Lookup table |
| villages | id PK, governorate_id FK, name_ar, name_en?, name_origin?, description?, latitude? DECIMAL(10,7), longitude? DECIMAL(10,7), location_description?, municipality_name?, area_km2? DECIMAL(10,2), elevation_m?, created_at, updated_at, deleted_at? | Soft delete |
| village_names | id PK, village_id FK, reference_id? FK, name, language_code?, name_type, valid_from_year?, valid_to_year? | Types: FORMER, ALTERNATIVE, HISTORICAL, TRANSLITERATION |
| village_neighbors | village_id PK FK, neighbor_village_id PK FK, created_at | Pair stored once, smaller id first |
| village_nearby_cities | id PK, village_id FK, name_ar, name_en?, distance_km? | UQ (village_id, name_ar) |
| references | id PK, title, author?, source_type, url?, publication_year? | Sources |
| population_records | id PK, village_id FK, reference_id FK, year, population, status, verified_by?, verified_at? | UQ (village_id, year, reference_id) |
| village_histories | id PK, village_id FK UQ, reference_id? FK, overview | One per village |
| historical_events | id PK, village_id FK, reference_id? FK, title, description, start_year?, end_year?, period_label? | |
| landmarks | id PK, village_id FK, reference_id? FK, name, type, description?, location_description? | |
| heritage_items | id PK, village_id FK, reference_id? FK, name, category, description | |
| crops | id PK, name_ar UQ, name_en? | Lookup table |
| village_crops | village_id PK FK, crop_id PK FK, notes? | Many-to-many |
| facilities | id PK, village_id FK, name, type, description? | |
| industries | id PK, village_id FK, name, type, description? | |
| users | id PK, username UQ, email UQ, password_hash, role, created_at | Roles: admin, editor, viewer |
| audit_logs | id PK, actor_id?, entity_type, entity_id, action, changed_at, change_details? JSON | History of changes |

## Modeling decisions

- **Population is a history, not a column.** One row per year and source, so figures can be compared and conflicts kept (ADR 0002).
- **Sources are shared.** One `references` row can support many records. A reference is mandatory for population and optional elsewhere, so incomplete knowledge can still be recorded.
- **Names are separate rows.** A village can have any number of former or alternative names with their periods.
- **Many-to-many for crops.** Crops are defined once, which allows searching villages by crop and reporting top crops.
- **Neighbours are symmetric.** Storing the smaller id first prevents the same pair appearing twice.
- **Nearby cities are not villages.** They are stored as names with a distance, without requiring a city table.
- **Missing data is NULL**, never a guessed value.
- **Polymorphic audit log.** `entity_type` + `entity_id` covers all entities with one table, at the cost of no foreign key.
- **No foreign key on `verified_by` and `actor_id`.** The history is kept independently of the users table.

## Integrity

- Foreign keys use `ON DELETE RESTRICT`, so records in use cannot be removed. The exceptions are `village_neighbors` and `village_nearby_cities`, which use `CASCADE`.
- Villages are soft deleted through `deleted_at`.
- Input rules such as coordinate ranges, positive area and year ranges are validated by the API.
- Related writes and their audit entry run in one transaction.

## Indexes

| Index | Columns | Reason |
|---|---|---|
| idx_villages_active_name | villages (deleted_at, name_ar) | Village list: filter active rows and sort by name. See `performance-report.md` |
| IDX_population_village_year | population_records (village_id, year) | Population by village and trends |
| UQ_population_village_year_reference | population_records (village_id, year, reference_id) | No duplicate figure from one source |
| IDX_historical_events_village_year | historical_events (village_id, start_year) | Events of a village by year |
| IDX_landmarks_village_type | landmarks (village_id, type) | Filter by type |
| IDX_heritage_items_village_category | heritage_items (village_id, category) | Filter by category |
| IDX_VILLAGE_NEIGHBORS_NEIGHBOR | village_neighbors (neighbor_village_id) | Look up the pair from the second side |

Primary keys and unique columns are indexed as well. `IDX_population_village_year` overlaps with the first two columns of the unique index and could be removed later.

## Raw SQL

- Population trends use the `LAG` window function and skip `DISPUTED` records.
- The top-crops report joins `crops`, `village_crops` and active `villages` with grouping.