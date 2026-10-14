# Qaryati - Database Schema

## 1. Villages

**Table:** `villages`

**Purpose:** Store the basic identity and geographic information of Palestinian villages.

| Column | Data Type | Constraint |
|---|---|---|
| id | BIGINT | PRIMARY KEY, AUTO_INCREMENT |
| name_ar | VARCHAR(150) | NOT NULL |
| name_en | VARCHAR(150) | NULL |
| name_origin | TEXT | NULL |
| description | TEXT | NULL |
| governorate_id | BIGINT | NOT NULL, FOREIGN KEY |
| latitude | DECIMAL(10,7) | NULL |
| longitude | DECIMAL(10,7) | NULL |
| location_description | TEXT | NULL |
| municipality_name | VARCHAR(150) | NULL |
| area_km2 | DECIMAL(10,2) | NULL |
| elevation_m | INT | NULL |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |
| deleted_at | DATETIME | NULL |

**Relationships:**
- `governorate_id` references `governorates(id)`.
- One governorate can contain many villages.
- One village can have multiple names, population records, historical events, landmarks, and other related records.

**Validation Rules:**
- `name_ar` cannot be empty.
- `governorate_id` must reference an existing governorate.
- Latitude must be between -90 and 90.
- Longitude must be between -180 and 180.
- Area cannot be negative.
- `deleted_at` is NULL for active records.

**Design Notes:**
- Population history, heritage, agriculture, and industries are stored in separate tables.
- Missing optional geographic data is stored as NULL.
- This is an initial schema design and is subject to team review before implementation.
- 
## 2. Governorates

**Table:** `governorates`

**Purpose:** Store governorate information and link each village to its governorate.

| Column | Data Type | Constraint |
|---|---|---|
| id | BIGINT | PRIMARY KEY, AUTO_INCREMENT |
| name_ar | VARCHAR(100) | NOT NULL, UNIQUE |
| name_en | VARCHAR(100) | NULL |

**Relationships:**
- One governorate can have many villages (One-to-Many).
- `villages.governorate_id` references `governorates.id`.

**Design Notes:**
- Governorates are stored separately to avoid repeating their names in every village record.
- A governorate must exist before villages can reference it.
- A governorate with linked villages cannot be deleted without handling those references.
- ## 3. Village Names
**Table:** village_names
**Purpose:** Store alternative, former, historical names and transliterations.
| Column | Type | Constraint |
|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT |
| village_id | BIGINT | NOT NULL, FK -> villages.id |
| name | VARCHAR(150) | NOT NULL |
| language_code | VARCHAR(10) | NULL |
| name_type | VARCHAR(30) | NOT NULL |
| valid_from_year | INT | NULL |
| valid_to_year | INT | NULL |
| reference_id | BIGINT | NULL, FK -> references.id |

## 4. Historical Events
**Table:** historical_events
| Column | Type | Constraint |
|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT |
| village_id | BIGINT | NOT NULL, FK -> villages.id |
| title | VARCHAR(200) | NOT NULL |
| description | TEXT | NULL |
| start_year | INT | NULL |
| end_year | INT | NULL |
| period_name | VARCHAR(100) | NULL |
| reference_id | BIGINT | NULL, FK -> references.id |

## 5. Landmarks
**Table:** landmarks
| Column | Type | Constraint |
|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT |
| village_id | BIGINT | NOT NULL, FK -> villages.id |
| name | VARCHAR(200) | NOT NULL |
| type | VARCHAR(60) | NOT NULL |
| description | TEXT | NULL |
| latitude | DECIMAL(10,7) | NULL |
| longitude | DECIMAL(10,7) | NULL |
| reference_id | BIGINT | NULL, FK -> references.id |

## 6. Heritage
**Table:** heritage
| Column | Type | Constraint |
|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT |
| village_id | BIGINT | NOT NULL, FK -> villages.id |
| title | VARCHAR(200) | NOT NULL |
| category | VARCHAR(60) | NOT NULL |
| description | TEXT | NULL |
| reference_id | BIGINT | NULL, FK -> references.id |

## 7. Population Records
**Table:** population_records
| Column | Type | Constraint |
|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT |
| village_id | BIGINT | NOT NULL, FK -> villages.id |
| year | INT | NOT NULL |
| population | INT | NOT NULL |
| reference_id | BIGINT | NOT NULL, FK -> references.id |

## 8. References
**Table:** references
| Column | Type | Constraint |
|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT |
| title | VARCHAR(255) | NOT NULL |
| author | VARCHAR(200) | NULL |
| source_type | VARCHAR(50) | NOT NULL |
| url | VARCHAR(1000) | NULL |
| publication_year | INT | NULL |

## 9. Audit Logs
**Table:** audit_logs
| Column | Type | Constraint |
|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT |
| user_id | BIGINT | NULL, FK -> users.id |
| entity_type | VARCHAR(100) | NOT NULL |
| entity_id | BIGINT | NOT NULL |
| action | VARCHAR(30) | NOT NULL |
| old_value | JSON | NULL |
| new_value | JSON | NULL |
| changed_at | DATETIME | NOT NULL |

## 10. Crops
**Table:** crops
| Column | Type | Constraint |
|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT |
| name_ar | VARCHAR(150) | NOT NULL, UNIQUE |
| name_en | VARCHAR(150) | NULL |

## 11. Village Crops
**Table:** village_crops
| Column | Type | Constraint |
|---|---|---|
| village_id | BIGINT | PK (composite), FK -> villages.id |
| crop_id | BIGINT | PK (composite), FK -> crops.id |
| notes | TEXT | NULL |

## 12. Industries
**Table:** industries
| Column | Type | Constraint |
|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT |
| village_id | BIGINT | NOT NULL, FK -> villages.id |
| name | VARCHAR(200) | NOT NULL |
| type | VARCHAR(60) | NOT NULL |
| description | TEXT | NULL |

## 13. Facilities
**Table:** facilities
| Column | Type | Constraint |
|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT |
| village_id | BIGINT | NOT NULL, FK -> villages.id |
| name | VARCHAR(200) | NOT NULL |
| type | VARCHAR(60) | NOT NULL |
| description | TEXT | NULL |

## 14. Users
**Table:** users
| Column | Type | Constraint |
|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT |
| username | VARCHAR(100) | NOT NULL, UNIQUE |
| email | VARCHAR(255) | NOT NULL, UNIQUE |
| password_hash | VARCHAR(255) | NOT NULL |
| role | VARCHAR(30) | NOT NULL |
| created_at | DATETIME | NOT NULL |

## Shared Design Rules
- All village-specific tables reference villages.id.
- Foreign keys must point to existing records.
- Missing optional information is stored as NULL.
- Population values cannot be negative.
- Population records include a year and a source.
- All latitude values must be between -90 and 90.
- All longitude values must be between -180 and 180.
- Historical date ranges must be valid when both ends are known.
- The village_crops table uses a composite primary key.
- The villages table uses soft deletion; related historical records are preserved.
- All important changes must be recorded in audit_logs.
- Passwords must be stored as secure hashes, never plaintext.
- Data conflicts must be reviewed rather than silently overwritten.
- Indexing will be added for frequently searched names, governorate IDs, foreign keys, historical periods, and population years, based on query and performance testing.
- Use Flyway migrations to implement schema changes consistently.
- This is the initial design and must be reviewed by the team before implementation.

  
