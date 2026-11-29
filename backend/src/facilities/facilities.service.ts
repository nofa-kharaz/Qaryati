import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
    const facility = this.facilitiesRepository.create({ ...dto, villageId });
    const saved = await this.facilitiesRepository.save(facility);

    await this.auditService.logChange({
      actorId,
      entityType: 'facilities',
      entityId: saved.id,
      action: 'CREATE',
      changeDetails: { before: null, after: saved },
    });
    return saved;
  }

  async update(
    facilityId: string,
    dto: Partial<CreateFacilityDto>,
    actorId: string | null = null,
  ): Promise<Facility> {
    const facility = await this.facilitiesRepository.findOneBy({
      id: facilityId,
    });
    if (!facility) {
      throw new NotFoundException('Facility not found');
    }
    const before = { ...facility };
    Object.assign(facility, dto);
    const saved = await this.facilitiesRepository.save(facility);

    await this.auditService.logChange({
      actorId,
      entityType: 'facilities',
      entityId: facilityId,
      action: 'UPDATE',
      changeDetails: { before, after: saved },
    });
    return saved;
  }

  async remove(
    facilityId: string,
    actorId: string | null = null,
  ): Promise<void> {
    const result = await this.facilitiesRepository.delete({ id: facilityId });
    if (!result.affected) {
      throw new NotFoundException('Facility not found');
    }

    await this.auditService.logChange({
      actorId,
      entityType: 'facilities',
      entityId: facilityId,
      action: 'DELETE',
      changeDetails: { before: { id: facilityId }, after: null },
    });
  }
}