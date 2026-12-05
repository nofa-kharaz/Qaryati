import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { VillageCrop } from './village-crop.entity';
import { CreateVillageCropDto } from './dto/create-village-crop.dto';
import { SearchByCropDto } from './dto/search-by-crop.dto';
import { VillagesService } from '../villages/villages.service';
import { CropsService } from '../crops/crops.service';
import { Village } from '../villages/village.entity';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class VillageCropsService {
  constructor(
    @InjectRepository(VillageCrop)
    private readonly villageCropsRepository: Repository<VillageCrop>,
    private readonly villagesService: VillagesService,
    private readonly cropsService: CropsService,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  async findByVillage(villageId: string): Promise<VillageCrop[]> {
    await this.villagesService.findOne(villageId);
    return this.villageCropsRepository.find({ where: { villageId } });
  }

  async findVillagesByCrop(cropId: string, query: SearchByCropDto) {
    await this.cropsService.findOne(cropId);

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const qb = this.villageCropsRepository
      .createQueryBuilder('vc')
      .innerJoin(Village, 'v', 'v.id = vc.villageId')
      .where('vc.cropId = :cropId', { cropId })
      .andWhere('v.deletedAt IS NULL');

    const totalRow = await qb
      .clone()
      .select('COUNT(*)', 'total')
      .getRawOne<{ total: string }>();

    const data = await qb
      .clone()
      .select('v.id', 'id')
      .addSelect('v.nameAr', 'nameAr')
      .addSelect('v.nameEn', 'nameEn')
      .orderBy('v.nameAr', 'ASC')
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany();

    return {
      data,
      meta: { page, limit, total: Number(totalRow?.total ?? 0) },
    };
  }

  async create(
    villageId: string,
    dto: CreateVillageCropDto,
    actorId: string | null = null,
  ): Promise<VillageCrop> {
    await this.villagesService.findOne(villageId);
    await this.cropsService.findOne(dto.cropId);

    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(VillageCrop);
      const existing = await repository.findOneBy({
        villageId,
        cropId: dto.cropId,
      });
      if (existing) {
        throw new ConflictException('Crop already linked to this village');
      }

      const link = repository.create({
        villageId,
        cropId: dto.cropId,
        notes: dto.notes ?? null,
      });
      const saved = await repository.save(link);

      await this.auditService.logChange(
        {
          actorId,
          entityType: 'village_crops',
          entityId: villageId,
          action: 'CREATE',
          changeDetails: { before: null, after: saved },
        },
        manager,
      );
      return saved;
    });
  }

  async remove(
    villageId: string,
    cropId: string,
    actorId: string | null = null,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const result = await manager
        .getRepository(VillageCrop)
        .delete({ villageId, cropId });
      if (!result.affected) {
        throw new NotFoundException('Link not found');
      }

      await this.auditService.logChange(
        {
          actorId,
          entityType: 'village_crops',
          entityId: villageId,
          action: 'DELETE',
          changeDetails: { before: { villageId, cropId }, after: null },
        },
        manager,
      );
    });
  }
}