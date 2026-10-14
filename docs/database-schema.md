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
  
