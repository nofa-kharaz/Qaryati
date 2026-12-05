import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { QueryRunner } from 'typeorm';
import { AppDataSource } from '../../data-source';

type Row = Record<string, unknown>;

interface Sourced {
  ref: string;
}

interface SeedVillage {
  nameAr: string;
  nameEn: string;
  governorate: string;
  latitude?: number;
  longitude?: number;
  areaKm2?: number;
  elevationM?: number;
  nameOrigin?: string;
  names?: (Sourced & { name: string; languageCode: string; nameType: string })[];
  population?: (Sourced & { year: number; population: number })[];
  history?: Sourced & { overview: string };
  events?: (Sourced & {
    title: string;
    description: string;
    startYear: number;
  })[];
  landmarks?: (Sourced & { name: string; type: string })[];
  heritage?: (Sourced & {
    name: string;
    category: string;
    description: string;
  })[];
  industries?: (Sourced & { name: string; type: string })[];
  facilities?: (Sourced & { name: string; type: string })[];
  crops?: string[];
  nearbyCities?: { nameAr: string; nameEn: string; distanceKm: number }[];
}

interface SeedData {
  governorates: [string, string][];
  references: Record<
    string,
    {
      title: string;
      sourceType: string;
      url?: string;
      publicationYear?: number;
    }
  >;
  crops: [string, string][];
  villages: SeedVillage[];
}

// Returns the id of an existing row, otherwise inserts it, so running the
// script twice does not duplicate data
async function findOrInsert(
  db: QueryRunner,
  table: string,
  key: Row,
  extra: Row = {},
): Promise<string> {
  const where = Object.keys(key)
    .map((c) => `\`${c}\` = ?`)
    .join(' AND ');
  const found = await db.query(
    `SELECT id FROM \`${table}\` WHERE ${where} LIMIT 1`,
    Object.values(key),
  );
  if (found.length > 0) return String(found[0].id);

  const row = { ...key, ...extra };
  const columns = Object.keys(row)
    .map((c) => `\`${c}\``)
    .join(', ');
  const marks = Object.keys(row)
    .map(() => '?')
    .join(', ');
  await db.query(
    `INSERT INTO \`${table}\` (${columns}) VALUES (${marks})`,
    Object.values(row),
  );
  const [{ id }] = await db.query('SELECT LAST_INSERT_ID() AS id');
  return String(id);
}

function required(map: Map<string, string>, key: string): string {
  const id = map.get(key);
  if (!id) throw new Error(`Unknown name in seed data: ${key}`);
  return id;
}

async function seed(db: QueryRunner): Promise<void> {
  const data = JSON.parse(
    readFileSync(join(__dirname, 'seed-data.json'), 'utf8'),
  ) as SeedData;

  const governorates = new Map<string, string>();
  for (const [nameAr, nameEn] of data.governorates) {
    const id = await findOrInsert(
      db,
      'governorates',
      { name_ar: nameAr },
      { name_en: nameEn },
    );
    governorates.set(nameAr, id);
  }

  const references = new Map<string, string>();
  for (const [key, r] of Object.entries(data.references)) {
    const id = await findOrInsert(
      db,
      'references',
      { title: r.title },
      {
        source_type: r.sourceType,
        url: r.url ?? null,
        publication_year: r.publicationYear ?? null,
      },
    );
    references.set(key, id);
  }
  const source = (item: Sourced) => ({
    reference_id: required(references, item.ref),
  });

  const crops = new Map<string, string>();
  for (const [nameAr, nameEn] of data.crops) {
    const id = await findOrInsert(
      db,
      'crops',
      { name_ar: nameAr },
      { name_en: nameEn },
    );
    crops.set(nameAr, id);
  }

  for (const v of data.villages) {
    const villageId = await findOrInsert(
      db,
      'villages',
      {
        name_ar: v.nameAr,
        governorate_id: required(governorates, v.governorate),
      },
      {
        name_en: v.nameEn,
        name_origin: v.nameOrigin ?? null,
        latitude: v.latitude ?? null,
        longitude: v.longitude ?? null,
        area_km2: v.areaKm2 ?? null,
        elevation_m: v.elevationM ?? null,
      },
    );
    const base = { village_id: villageId };

    for (const n of v.names ?? []) {
      await findOrInsert(
        db,
        'village_names',
        { ...base, name: n.name },
        { language_code: n.languageCode, name_type: n.nameType, ...source(n) },
      );
    }
    for (const p of v.population ?? []) {
      await findOrInsert(
        db,
        'population_records',
        { ...base, year: p.year, ...source(p) },
        { population: p.population },
      );
    }
    if (v.history) {
      await findOrInsert(db, 'village_histories', base, {
        overview: v.history.overview,
        ...source(v.history),
      });
    }
    for (const e of v.events ?? []) {
      await findOrInsert(
        db,
        'historical_events',
        { ...base, title: e.title },
        { description: e.description, start_year: e.startYear, ...source(e) },
      );
    }
    for (const l of v.landmarks ?? []) {
      await findOrInsert(
        db,
        'landmarks',
        { ...base, name: l.name },
        { type: l.type, ...source(l) },
      );
    }
    for (const h of v.heritage ?? []) {
      await findOrInsert(
        db,
        'heritage_items',
        { ...base, name: h.name },
        { category: h.category, description: h.description, ...source(h) },
      );
    }
    for (const table of ['industries', 'facilities'] as const) {
      for (const item of v[table] ?? []) {
        await findOrInsert(
          db,
          table,
          { ...base, name: item.name },
          { type: item.type },
        );
      }
    }
    for (const cropName of v.crops ?? []) {
      await db.query(
        'INSERT IGNORE INTO village_crops (village_id, crop_id) VALUES (?, ?)',
        [villageId, required(crops, cropName)],
      );
    }
    for (const city of v.nearbyCities ?? []) {
      await findOrInsert(
        db,
        'village_nearby_cities',
        { ...base, name_ar: city.nameAr },
        { name_en: city.nameEn, distance_km: city.distanceKm },
      );
    }
  }

  // Extra villages for load testing only, e.g. SEED_BULK=5000
  const bulk = Number(process.env.SEED_BULK ?? 0);
  const governorateIds = [...governorates.values()];
  for (let i = 1; i <= bulk; i++) {
    await findOrInsert(
      db,
      'villages',
      {
        name_ar: `[حمل] قرية ${i}`,
        governorate_id: governorateIds[i % governorateIds.length],
      },
      { name_en: `Load Village ${i}` },
    );
  }
}

async function main(): Promise<void> {
  await AppDataSource.initialize();
  const db = AppDataSource.createQueryRunner();
  try {
    await db.startTransaction();
    await seed(db);
    await db.commitTransaction();
    console.log('Seed completed');
  } catch (error) {
    if (db.isTransactionActive) await db.rollbackTransaction();
    throw error;
  } finally {
    await db.release();
    await AppDataSource.destroy();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});