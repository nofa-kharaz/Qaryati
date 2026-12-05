import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { NearbyCity } from './nearby-city.entity';
import { AddNearbyCityDto } from './dto/add-nearby-city.dto';
import { VillagesService } from '../villages/villages.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class NearbyCitiesService {
  constructor(
    @InjectRepository(NearbyCity)
    private readonly citiesRepository: Repository<NearbyCity>,
    private readonly villagesService: VillagesService,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  async findByVillage(villageId: string): Promise<NearbyCity[]> {
    await this.villagesService.findOne(villageId);
    return this.citiesRepository.find({
      where: { villageId },
      order: { distanceKm: 'ASC', nameAr: 'ASC' },
    });
  }

  async add(
    villageId: string,
    dto: AddNearbyCityDto,
    actorId: string | null = null,
  ): Promise<NearbyCity> {
    await this.villagesService.findOne(villageId);

    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(NearbyCity);
      // A duplicate name is rejected by the unique key (409)
      const saved = await repository.save(
        repository.create({
          villageId,
          nameAr: dto.nameAr,
          nameEn: dto.nameEn ?? null,
          distanceKm: dto.distanceKm?.toString() ?? null,
        }),
      );

      await this.auditService.logChange(
        {
          actorId,
          entityType: 'village_nearby_cities',
          entityId: saved.id,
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
    cityId: string,
    actorId: string | null = null,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const result = await manager
        .getRepository(NearbyCity)
        .delete({ id: cityId, villageId });
      if (!result.affected) {
        throw new NotFoundException('Nearby city not found');
      }

      await this.auditService.logChange(
        {
          actorId,
          entityType: 'village_nearby_cities',
          entityId: cityId,
          action: 'DELETE',
          changeDetails: { before: { villageId, cityId }, after: null },
        },
        manager,
      );
    });
  }
}