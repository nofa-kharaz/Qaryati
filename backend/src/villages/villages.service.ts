import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { Village } from './village.entity';
import { CreateVillageDto } from './dto/create-village.dto';
import { UpdateVillageDto } from './dto/update-village.dto';
import { SearchVillagesDto } from './dto/search-villages.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class VillagesService {
  constructor(
    @InjectRepository(Village)
    private readonly villageRepository: Repository<Village>,
    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  // Find an active (not deleted) village using the given repository
  private async findActive(
    repository: Repository<Village>,
    id: string,
  ): Promise<Village> {
    const village = await repository.findOne({
      where: { id, deletedAt: IsNull() },
    });

    if (!village) {
      throw new NotFoundException('Village not found');
    }

    return village;
  }

  // Add a new village
  async create(dto: CreateVillageDto): Promise<Village> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Village);

      const village = repository.create({
        ...dto,
        governorateId: dto.governorateId,
        latitude: dto.latitude?.toString() ?? null,
        longitude: dto.longitude?.toString() ?? null,
        areaKm2: dto.areaKm2?.toString() ?? null,
      });

      const saved = await repository.save(village);

      // Audit CREATE
      await this.auditService.logChange(
        {
          entityType: 'villages',
          entityId: saved.id,
          action: 'CREATE',
          changeDetails: {
            before: null,
            after: saved,
          },
        },
        manager,
      );

      return saved;
    });
  }

  // Get all active villages
  async findAll(query: SearchVillagesDto) {
    const {
      name,
      governorateId,
      sortBy = 'nameAr',
      order = 'ASC',
      page = 0,
      size = 10,
    } = query;

    const qb = this.villageRepository
      .createQueryBuilder('village')
      .where('village.deleted_at IS NULL');

    // Search by Arabic or English village name
    if (name?.trim()) {
      qb.andWhere(
        '(village.name_ar LIKE :name OR village.name_en LIKE :name)',
        { name: `%${name.trim()}%` },
      );
    }

    // Filter by governorate
    if (governorateId) {
      qb.andWhere(
        'village.governorate_id = :governorateId',
        { governorateId },
      );
    }

    const sortColumns: Record<string, string> = {
      nameAr: 'village.name_ar',
      nameEn: 'village.name_en',
      createdAt: 'village.created_at',
    };

    const safeSort = sortColumns[sortBy] ?? sortColumns.nameAr;
    const safeOrder = order === 'DESC' ? 'DESC' : 'ASC';
    const safePage = Number.isInteger(page) && page >= 0 ? page : 0;
    const safeSize = Number.isInteger(size)
      ? Math.min(100, Math.max(1, size))
      : 10;

    qb.orderBy(safeSort, safeOrder)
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

  // Get one village by ID
  async findOne(id: string): Promise<Village> {
    return this.findActive(this.villageRepository, id);
  }

  // Update village information
  async update(
    id: string,
    dto: UpdateVillageDto,
  ): Promise<Village> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Village);
      const village = await this.findActive(repository, id);

      // Copy of the old values for the audit log
      const before = { ...village };

      if (dto.latitude !== undefined) {
        village.latitude = dto.latitude.toString();
      }

      if (dto.longitude !== undefined) {
        village.longitude = dto.longitude.toString();
      }

      if (dto.areaKm2 !== undefined) {
        village.areaKm2 = dto.areaKm2.toString();
      }

      const { latitude, longitude, areaKm2, ...otherFields } = dto;

      Object.assign(village, otherFields);

      const saved = await repository.save(village);

      // Audit UPDATE
      await this.auditService.logChange(
        {
          entityType: 'villages',
          entityId: saved.id,
          action: 'UPDATE',
          changeDetails: {
            before,
            after: saved,
          },
        },
        manager,
      );

      return saved;
    });
  }

  // Soft delete a village
  async remove(id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Village);
      const village = await this.findActive(repository, id);

      await repository.softDelete(id);

      // Audit DELETE
      await this.auditService.logChange(
        {
          entityType: 'villages',
          entityId: village.id,
          action: 'DELETE',
          changeDetails: {
            before: village,
            after: null,
          },
        },
        manager,
      );
    });
  }
}