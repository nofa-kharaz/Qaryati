
import {
  Injectable,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Village } from '../villages/village.entity';
import { HistoricalSearchDto } from './dto/historical-search.dto';

@Injectable()
export class HistoricalSearchService {
  constructor(
    @InjectRepository(Village)
    private readonly villageRepository: Repository<Village>,
  ) {}

  async search(dto: HistoricalSearchDto) {
    const {
      name,
      eventTitle,
      fromYear,
      toYear,
      periodLabel,
      landmarkName,
      landmarkType,
      page = 0,
      size = 10,
    } = dto;

    // Validate year range
    if (
      fromYear !== undefined &&
      toYear !== undefined &&
      fromYear > toYear
    ) {
      throw new BadRequestException(
        'fromYear must be less than or equal to toYear',
      );
    }

    const qb = this.villageRepository
      .createQueryBuilder('village')
      .where('village.deleted_at IS NULL');

    // Search by current or historical village names
    if (name?.trim()) {
      qb.andWhere(
        `(
          village.name_ar LIKE :villageName
          OR village.name_en LIKE :villageName
          OR EXISTS (
            SELECT 1
            FROM village_names vn
            WHERE vn.village_id = village.id
              AND vn.name LIKE :villageName
          )
        )`,
        { villageName: `%${name.trim()}%` },
      );
    }

    // Historical events filters
    const eventConditions: string[] = [];
    const eventParams: Record<string, string | number> = {};

    if (eventTitle?.trim()) {
      eventConditions.push('he.title LIKE :eventTitle');
      eventParams.eventTitle = `%${eventTitle.trim()}%`;
    }

    if (periodLabel?.trim()) {
      eventConditions.push('he.period_label LIKE :periodLabel');
      eventParams.periodLabel = `%${periodLabel.trim()}%`;
    }

    if (fromYear !== undefined) {
      eventConditions.push(
        'COALESCE(he.end_year, he.start_year) >= :fromYear',
      );
      eventParams.fromYear = fromYear;
    }

    if (toYear !== undefined) {
      eventConditions.push(
        'COALESCE(he.start_year, he.end_year) <= :toYear',
      );
      eventParams.toYear = toYear;
    }

    if (eventConditions.length > 0) {
      qb.andWhere(
        `EXISTS (
          SELECT 1
          FROM historical_events he
          WHERE he.village_id = village.id
            AND ${eventConditions.join(' AND ')}
        )`,
        eventParams,
      );
    }

    // Landmarks filters
    const landmarkConditions: string[] = [];
    const landmarkParams: Record<string, string> = {};

    if (landmarkName?.trim()) {
      landmarkConditions.push('lm.name LIKE :landmarkName');
      landmarkParams.landmarkName =
        `%${landmarkName.trim()}%`;
    }

    if (landmarkType) {
      landmarkConditions.push('lm.type = :landmarkType');
      landmarkParams.landmarkType = landmarkType;
    }

    if (landmarkConditions.length > 0) {
      qb.andWhere(
        `EXISTS (
          SELECT 1
          FROM landmarks lm
          WHERE lm.village_id = village.id
            AND ${landmarkConditions.join(' AND ')}
        )`,
        landmarkParams,
      );
    }

    // Pagination
    const safePage =
      Number.isInteger(page) && page >= 0 ? page : 0;

    const safeSize =
      Number.isInteger(size)
        ? Math.min(100, Math.max(1, size))
        : 10;

    qb.orderBy('village.name_ar', 'ASC')
      .addOrderBy('village.id', 'ASC')
      .skip(safePage * safeSize)
      .take(safeSize);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page: safePage,
      size: safeSize,
      totalPages: Math.ceil(total / safeSize),
    };
  }
}
