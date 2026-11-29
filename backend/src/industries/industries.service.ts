import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Industry } from './industry.entity';
import { CreateIndustryDto } from './dto/create-industry.dto';
import { VillagesService } from '../villages/villages.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class IndustriesService {
  constructor(
    @InjectRepository(Industry)
    private readonly industriesRepository: Repository<Industry>,
    private readonly villagesService: VillagesService,
    private readonly auditService: AuditService,
  ) {}

  async findByVillage(villageId: string): Promise<Industry[]> {
    await this.villagesService.findOne(villageId);
    return this.industriesRepository.find({ where: { villageId } });
  }

  async create(
    villageId: string,
    dto: CreateIndustryDto,
    actorId: string | null = null,
  ): Promise<Industry> {
    await this.villagesService.findOne(villageId);
    const industry = this.industriesRepository.create({ ...dto, villageId });
    const saved = await this.industriesRepository.save(industry);

    await this.auditService.logChange({
      actorId,
      entityType: 'industries',
      entityId: saved.id,
      action: 'CREATE',
      changeDetails: { before: null, after: saved },
    });
    return saved;
  }

  async update(
    industryId: string,
    dto: Partial<CreateIndustryDto>,
    actorId: string | null = null,
  ): Promise<Industry> {
    const industry = await this.industriesRepository.findOneBy({
      id: industryId,
    });
    if (!industry) {
      throw new NotFoundException('Industry not found');
    }
    const before = { ...industry };
    Object.assign(industry, dto);
    const saved = await this.industriesRepository.save(industry);

    await this.auditService.logChange({
      actorId,
      entityType: 'industries',
      entityId: industryId,
      action: 'UPDATE',
      changeDetails: { before, after: saved },
    });
    return saved;
  }

  async remove(
    industryId: string,
    actorId: string | null = null,
  ): Promise<void> {
    const result = await this.industriesRepository.delete({ id: industryId });
    if (!result.affected) {
      throw new NotFoundException('Industry not found');
    }

    await this.auditService.logChange({
      actorId,
      entityType: 'industries',
      entityId: industryId,
      action: 'DELETE',
      changeDetails: { before: { id: industryId }, after: null },
    });
  }
}