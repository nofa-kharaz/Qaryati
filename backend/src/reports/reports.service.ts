import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

interface TopCropRow {
  id: string;
  nameAr: string;
  nameEn: string | null;
  villagesCount: string;
}

@Injectable()
export class ReportsService {
  constructor(private readonly dataSource: DataSource) {}

  async topCrops(limit: number) {
    const safeLimit = Math.min(Math.max(limit, 1), 100);

    const rows: TopCropRow[] = await this.dataSource.query(
      `SELECT c.id AS id,
              c.name_ar AS nameAr,
              c.name_en AS nameEn,
              COUNT(vc.village_id) AS villagesCount
       FROM crops c
       INNER JOIN village_crops vc ON vc.crop_id = c.id
       INNER JOIN villages v ON v.id = vc.village_id AND v.deleted_at IS NULL
       GROUP BY c.id, c.name_ar, c.name_en
       ORDER BY villagesCount DESC, c.name_ar ASC
       LIMIT ?`,
      [safeLimit],
    );

    return rows.map((row) => ({
      ...row,
      villagesCount: Number(row.villagesCount),
    }));
  }
}