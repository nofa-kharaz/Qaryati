import type { QueryRunner } from 'typeorm';
import { AppDataSource } from '../../data-source';

// Removes the fictional demo data and adds sourced facilities, industries and
// neighbouring villages. Run it after the main seed.
const DEMO = '%(تجريبي)';
const DEMO_SOURCE = 'بيانات تجريبية مخترعة - ليست مصدراً حقيقياً';

const SOURCES = {
  battir: {
    title: 'Bethlehem University - Battir village (undated)',
    url: 'https://www.bethlehem.edu/?p=9659',
  },
  battirProfile: {
    title: 'Bethlehem Governorate portal - Battir Village Profile',
    url: 'https://www.bethlehem.ps/en/Article/75/Battir-Village-Profile',
  },
  battirWiki: {
    title: 'دائرة المعارف الفلسطينية - بتير (بدون تاريخ للمعلومة)',
    url: 'https://palwiki.najah.edu/index.php/%D8%A8%D8%AA%D9%8A%D8%B1',
  },
  battirMedomed: {
    title: 'MedOmed - Battir and surroundings (undated)',
    url: 'https://medomed.org/?p=13326',
  },
  sebastia: {
    title: 'ARIJ - دليل بلدة سبسطية (بيانات 2012-2013)',
    url: 'http://vprofile.arij.org/nablus/ar/pdfs/vprofile/Sabastiya_vp_ar.pdf',
  },
  burqin: {
    title: 'موسوعة القرى الفلسطينية - برقين',
    url: 'https://palqura.com/download/808/%D8%A8%D8%B1%D9%82%D9%8A%D9%86',
  },
  burqinWiki: {
    title: 'ويكيبيديا العربية - برقين (جنين)',
    url: 'https://ar.wikipedia.org/wiki/%D8%A8%D8%B1%D9%82%D9%8A%D9%86_(%D8%AC%D9%86%D9%8A%D9%86)',
  },
};

type Source = keyof typeof SOURCES;
type Item = [name: string, type: string, source: Source];

const villages: {
  nameAr: string;
  facilities: Item[];
  industries: Item[];
  neighbors: [nameAr: string, nameEn: string][];
  neighborSource: Source;
}[] = [
  {
    nameAr: 'بتير',
    facilities: [
      ['مدرسة حكومية أساسية للبنين', 'school', 'battir'],
      ['مدرسة حكومية ثانوية للبنين', 'school', 'battir'],
      ['مدرسة حكومية ثانوية للبنات', 'school', 'battir'],
      ['مدرسة أساسية للبنات (وكالة الغوث)', 'school', 'battir'],
      ['مركز المرأة والطفل', 'community_center', 'battir'],
      ['مركز لجان العمل الصحي', 'health_center', 'battir'],
      ['نادي بتير الرياضي', 'sports_club', 'battir'],
    ],
    industries: [
      ['معاصر الزيتون (معصرتان)', 'olive_press', 'battirWiki'],
      ['ورش الحدادة والنجارة والألمنيوم (10 ورش)', 'workshop', 'battirMedomed'],
    ],
    neighbors: [
      ['حوسان', 'Husan'],
      ['الولجة', 'Al Walaja'],
      ['الخضر', 'Al Khader'],
    ],
    neighborSource: 'battirProfile',
  },
  {
    nameAr: 'سبسطية',
    facilities: [
      ['مدرسة سبسطية الأساسية للبنين', 'school', 'sebastia'],
      ['مدرسة سبسطية الثانوية للبنات', 'school', 'sebastia'],
      ['مدرسة سبسطية الثانوية المختلطة', 'school', 'sebastia'],
      ['مركز ابن سينا الصحي الحكومي', 'health_center', 'sebastia'],
      ['مركز الأمومة والطفولة', 'health_center', 'sebastia'],
      ['روضة جمعية سبسطية الخيرية', 'kindergarten', 'sebastia'],
    ],
    industries: [
      ['معاصر الزيتون (معصرتان)', 'olive_press', 'sebastia'],
      ['ورش الصناعات المهنية (11 ورشة)', 'workshop', 'sebastia'],
    ],
    neighbors: [['برقة', 'Burqa']],
    neighborSource: 'sebastia',
  },
  {
    nameAr: 'برقين',
    facilities: [
      ['مدارس البلدة للبنين والبنات (ثلاث مدارس)', 'school', 'burqin'],
      ['العيادة الصحية العامة (تأسست 1979)', 'clinic', 'burqinWiki'],
      ['جمعية برقين الخيرية (تأسست 1973)', 'association', 'burqin'],
      ['مركز تدريب الخياطة والنسيج', 'training_center', 'burqin'],
    ],
    industries: [['جمعية النساء لإنتاج الزعتر واللبن والمربى', 'food', 'burqin']],
    neighbors: [
      ['كفر دان', 'Kafr Dan'],
      ['الهاشمية', 'Al Hashimiya'],
      ['كفر قود', 'Kafr Qud'],
    ],
    neighborSource: 'burqin',
  },
];

const describe = (key: Source) =>
  `المصدر: ${SOURCES[key].title} | ${SOURCES[key].url}`;

async function removeDemo(db: QueryRunner): Promise<void> {
  await db.query(
    'DELETE FROM population_records WHERE reference_id IN (SELECT id FROM `references` WHERE title = ?)',
    [DEMO_SOURCE],
  );
  await db.query('DELETE FROM facilities WHERE name LIKE ?', [DEMO]);
  await db.query('DELETE FROM industries WHERE name LIKE ?', [DEMO]);
  // Their neighbour rows are removed by ON DELETE CASCADE
  await db.query('DELETE FROM villages WHERE name_ar LIKE ?', [DEMO]);
  await db.query('DELETE FROM `references` WHERE title = ?', [DEMO_SOURCE]);
}

async function addSourced(db: QueryRunner): Promise<void> {
  for (const source of Object.values(SOURCES)) {
    const found = await db.query('SELECT id FROM `references` WHERE url = ?', [
      source.url,
    ]);
    if (found.length === 0) {
      await db.query(
        'INSERT INTO `references` (title, source_type, url) VALUES (?, ?, ?)',
        [source.title, 'website', source.url],
      );
    }
  }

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
      for (const [name, type, source] of items) {
        const exists = await db.query(
          `SELECT id FROM \`${table}\` WHERE village_id = ? AND name = ?`,
          [villageId, name],
        );
        if (exists.length === 0) {
          await db.query(
            `INSERT INTO \`${table}\` (village_id, name, type, description) VALUES (?, ?, ?, ?)`,
            [villageId, name, type, describe(source)],
          );
        }
      }
    }

    for (const [nameAr, nameEn] of v.neighbors) {
      let neighbor = await db.query(
        'SELECT id FROM villages WHERE name_ar = ? AND governorate_id = ? LIMIT 1',
        [nameAr, found[0].governorate_id],
      );
      if (neighbor.length === 0) {
        await db.query(
          'INSERT INTO villages (name_ar, name_en, governorate_id, description) VALUES (?, ?, ?, ?)',
          [nameAr, nameEn, found[0].governorate_id, describe(v.neighborSource)],
        );
        neighbor = await db.query('SELECT LAST_INSERT_ID() AS id');
      }
      // The pair is stored once, smaller id first (same rule as the API)
      const pair = [villageId, String(neighbor[0].id)].sort((a, b) =>
        BigInt(a) < BigInt(b) ? -1 : 1,
      );
      await db.query(
        'INSERT IGNORE INTO village_neighbors (village_id, neighbor_village_id) VALUES (?, ?)',
        pair,
      );
    }
  }
}

async function main(): Promise<void> {
  await AppDataSource.initialize();
  const db = AppDataSource.createQueryRunner();
  try {
    await db.startTransaction();
    await removeDemo(db);
    await addSourced(db);
    await db.commitTransaction();
    console.log('Facilities seed completed');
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