import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  FindManyOptions,
  FindOptionsWhere,
  Like,
  ObjectLiteral,
  Repository,
} from 'typeorm';

import { Reference } from '../references/references.entity';
import { Crop } from '../crops/crop.entity';
import { Landmark } from '../landmarks/landmark.entity';
import { Heritage } from '../heritage/heritage.entity';
import { HistoricalEvent } from '../historical-events/historical-event.entity';
import { VillagesService } from '../villages/villages.service';
import {
  ListCropsDto,
  ListEventsDto,
  ListHeritageDto,
  ListLandmarksDto,
  ListReferencesDto,
  PageQueryDto,
} from './list-query.dto';

// Read side of the list endpoints: filtering, sorting and pagination
@Injectable()
export class ListingService {
  constructor(
    @InjectRepository(Reference)
    private readonly references: Repository<Reference>,
    @InjectRepository(Crop)
    private readonly crops: Repository<Crop>,
    @InjectRepository(Landmark)
    private readonly landmarks: Repository<Landmark>,
    @InjectRepository(Heritage)
    private readonly heritage: Repository<Heritage>,
    @InjectRepository(HistoricalEvent)
    private readonly events: Repository<HistoricalEvent>,
    private readonly villagesService: VillagesService,
  ) {}

  listReferences(query: ListReferencesDto) {
    const where: FindOptionsWhere<Reference> = {};
    if (query.title) where.title = Like(`%${query.title}%`);
    if (query.sourceType) where.sourceType = query.sourceType;

    return this.paginate(this.references, query, {
      where,
      order: { [query.sortBy]: query.order, id: 'ASC' },
    });
  }

  listCrops(query: ListCropsDto) {
    // Match the Arabic or the English name
    const where = query.name
      ? [
          { nameAr: Like(`%${query.name}%`) },
          { nameEn: Like(`%${query.name}%`) },
        ]
      : {};

    return this.paginate(this.crops, query, {
      where,
      order: { [query.sortBy]: query.order, id: 'ASC' },
    });
  }

  async listLandmarks(villageId: string, query: ListLandmarksDto) {
    await this.villagesService.findOne(villageId);

    const where: FindOptionsWhere<Landmark> = { villageId };
    if (query.name) where.name = Like(`%${query.name}%`);
    if (query.type) where.type = query.type;

    return this.paginate(this.landmarks, query, {
      where,
      order: { [query.sortBy]: query.order, id: 'ASC' },
    });
  }

  async listHeritage(villageId: string, query: ListHeritageDto) {
    await this.villagesService.findOne(villageId);

    const where: FindOptionsWhere<Heritage> = { villageId };
    if (query.name) where.name = Like(`%${query.name}%`);
    if (query.category) where.category = query.category;

    return this.paginate(this.heritage, query, {
      where,
      order: { [query.sortBy]: query.order, id: 'ASC' },
    });
  }

  async listEvents(villageId: string, query: ListEventsDto) {
    const { fromYear, toYear } = query;
    if (fromYear !== undefined && toYear !== undefined && fromYear > toYear) {
      throw new BadRequestException(
        'fromYear must be less than or equal to toYear',
      );
    }
    await this.villagesService.findOne(villageId);

    const where: FindOptionsWhere<HistoricalEvent> = { villageId };
    if (query.title) where.title = Like(`%${query.title}%`);
    if (fromYear !== undefined || toYear !== undefined) {
      where.startYear = Between(fromYear ?? -100000, toYear ?? 100000);
    }

    return this.paginate(this.events, query, {
      where,
      order: { [query.sortBy]: query.order, id: 'ASC' },
    });
  }

  private async paginate<T extends ObjectLiteral>(
    repository: Repository<T>,
    { page, size }: PageQueryDto,
    options: FindManyOptions<T>,
  ) {
    const [data, total] = await repository.findAndCount({
      ...options,
      skip: page * size,
      take: size,
    });

    return { data, total, page, size, totalPages: Math.ceil(total / size) };
  }
}