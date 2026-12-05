import type { QueryRunner } from 'typeorm';
import { AppDataSource } from '../../data-source';

// FICTIONAL data, only to show that every feature works. Every item is marked
// with "تجريبي" so it can never be mistaken for a documented fact.
// Run it after the main seed.
const MARK = '(تجريبي)';
const DEMO_SOURCE = 'بيانات تجريبية مخترعة - ليست مصدراً حقيقياً';

type Item = [name: string, type: string];

const villages: {
  nameAr: string;
  neighborAr: string;
  neighborEn: string;
  facilities: Item[];
  industries: Item[];
}[] = [
  {
    nameAr: 'بتير',
    neighborAr: 'خربة الزيتونة',
    neighborEn: 'Demo Khirbet Al-Zaytouna',
    facilities: [
      ['مدرسة الياسمين الأساسية', 'school'],
      ['عيادة الوادي الصحية', 'clinic'],
    ],
    industries: [
      ['معصرة السنديان', 'olive_press'],
      ['مشغل التطريز', 'handicraft'],
    ],
  },
  {
    nameAr: 'سبسطية',
    neighborAr: 'خربة التل',
    neighborEn: 'Demo Khirbet Al-Tal',
    facilities: [
      ['مدرسة الأعمدة الثانوية', 'school'],
      ['مركز التل الثقافي', 'cultural_center'],
    ],
    industries: [['مشغل الفخار', 'handicraft']],
  },
  {
    nameAr: 'برقين',
    neighborAr: 'خربة السهل',
    neighborEn: 'Demo Khirbet Al-Sahl',
    facilities: [
      ['مدرسة المرج الأساسية', 'school'],
      ['عيادة السهل', 'clinic'],
    ],
    industries: [['مصنع ألبان المرج', 'food']],
  },
];

async function findId(
  db: QueryRunner,
  sql: string,
  params: unknown[],
): Promise<string | undefined> {
  const rows = await db.query(sql, params);
  return rows.length > 0 ? String(rows[0].id) : undefined;
}

async function insert(
  db: QueryRunner,
  sql: string,
  params: unknown[],
): Promise<string> {
  await db.query(sql, params);
  const [{ id }] = await db.query('SELECT LAST_INSERT_ID() AS id');
  return String(id);
}

async function seedDemo(db: QueryRunner): Promise<void> {
  const referenceId =
    (await findId(db, 'SELECT id FROM `references` WHERE title = ?', [
      DEMO_SOURCE,
    ])) ??
    (await insert(
      db,
      'INSERT INTO `references` (title, source_type) VALUES (?, ?)',
      [DEMO_SOURCE, 'demo'],
    ));

  for (const v of villages) {
    const found = await db.query(
      'SELECT id, governorate_id FROM villages WHERE name_ar = ? AND deleted_at IS NULL LIMIT 1',
      [v.nameAr],
    );
    if (found.length === 0) {
      throw new Error(`Village ${v.nameAr} not found: run "npm run seed" first`);
    }
    const villageId = String(found[0].id);

    for (const [table, items] of [
      ['facilities', v.facilities],
      ['industries', v.industries],
    ] as const) {
      for (const [name, type] of items) {
        const fullName = `${name} ${MARK}`;
        const exists = await findId(
          db,
          `SELECT id FROM \`${table}\` WHERE village_id = ? AND name = ?`,
          [villageId, fullName],
        );
        if (!exists) {
          await db.query(
            `INSERT INTO \`${table}\` (village_id, name, type) VALUES (?, ?, ?)`,
            [villageId, fullName, type],
          );
        }
      }
    }

    // A fictional neighbouring village in the same governorate
    const neighborName = `${v.neighborAr} ${MARK}`;
    const neighborId =
      (await findId(db, 'SELECT id FROM villages WHERE name_ar = ?', [
        neighborName,
      ])) ??
      (await insert(
        db,
        'INSERT INTO villages (name_ar, name_en, governorate_id) VALUES (?, ?, ?)',
        [neighborName, v.neighborEn, found[0].governorate_id],
      ));

    // The pair is stored once, smaller id first (same rule as the API)
    const pair = [villageId, neighborId].sort((a, b) =>
      BigInt(a) < BigInt(b) ? -1 : 1,
    );
    await db.query(
      'INSERT IGNORE INTO village_neighbors (village_id, neighbor_village_id) VALUES (?, ?)',
      pair,
    );

    if (v.nameAr === 'سبسطية') {
      const record = await findId(
        db,
        'SELECT id FROM population_records WHERE village_id = ? AND year = ?',
        [villageId, 2007],
      );
      if (!record) {
        await db.query(
          'INSERT INTO population_records (village_id, year, population, reference_id) VALUES (?, ?, ?, ?)',
          [villageId, 2007, 2800, referenceId],
        );
      }
    }
  }
}

async function main(): Promise<void> {
  await AppDataSource.initialize();
  const db = AppDataSource.createQueryRunner();
  try {
    await db.startTransaction();
    await seedDemo(db);
    await db.commitTransaction();
    console.log('Demo seed completed');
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