import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Facility } from './facility.entity';
import { CreateFacilityDto } from './dto/create-facility.dto';
import { VillagesService } from '../villages/villages.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class FacilitiesService {
  constructor(
    @InjectRepository(Facility)
    private readonly facilitiesRepository: Repository<Facility>,
    private readonly villagesService: VillagesService,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  async findByVillage(villageId: string): Promise<Facility[]> {
    await this.villagesService.findOne(villageId);
    return this.facilitiesRepository.find({ where: { villageId } });
  }

  async create(
    villageId: string,
    dto: CreateFacilityDto,
    actorId: string | null = null,
  ): Promise<Facility> {
    await this.villagesService.findOne(villageId);

    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Facility);
      const facility = repository.create({ ...dto, villageId });
      const saved = await repository.save(facility);

      await this.auditService.logChange(
        {
          actorId,
          entityType: 'facilities',
          entityId: saved.id,
          action: 'CREATE',
          changeDetails: { before: null, after: saved },
        },
        manager,
      );
      return saved;
    });
  }

  async update(
    facilityId: string,
    dto: Partial<CreateFacilityDto>,
    actorId: string | null = null,
  ): Promise<Facility> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Facility);
      const facility = await repository.findOneBy({ id: facilityId });
      if (!facility) {
        throw new NotFoundException('Facility not found');
      }
      const before = { ...facility };
      Object.assign(facility, dto);
      const saved = await repository.save(facility);

      await this.auditService.logChange(
        {
          actorId,
          entityType: 'facilities',
          entityId: facilityId,
          action: 'UPDATE',
          changeDetails: { before, after: saved },
        },
        manager,
      );
      return saved;
    });
  }

  async remove(
    facilityId: string,
    actorId: string | null = null,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const result = await manager
        .getRepository(Facility)
        .delete({ id: facilityId });
      if (!result.affected) {
        throw new NotFoundException('Facility not found');
      }

      await this.auditService.logChange(
        {
          actorId,
          entityType: 'facilities',
          entityId: facilityId,
          action: 'DELETE',
          changeDetails: { before: { id: facilityId }, after: null },
        },
        manager,
      );
    });
  }
}