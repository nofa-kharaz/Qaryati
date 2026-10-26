import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Industry } from './industry.entity';
import { CreateIndustryDto } from './dto/create-industry.dto';
import { VillagesService } from '../villages/villages.service';

@Injectable()
export class IndustriesService {
  constructor(
    @InjectRepository(Industry)
    private readonly industriesRepository: Repository<Industry>,
    private readonly villagesService: VillagesService,
  ) {}

  async findByVillage(villageId: string): Promise<Industry[]> {
    await this.villagesService.findOne(villageId);
    return this.industriesRepository.find({ where: { villageId } });
  }

  async create(villageId: string, dto: CreateIndustryDto): Promise<Industry> {
    await this.villagesService.findOne(villageId);
    const industry = this.industriesRepository.create({ ...dto, villageId });
    return this.industriesRepository.save(industry);
  }

  async update(
    industryId: string,
    dto: Partial<CreateIndustryDto>,
  ): Promise<Industry> {
    const industry = await this.industriesRepository.findOneBy({
      id: industryId,
    });
    if (!industry) {
      throw new NotFoundException('Industry not found');
    }
    Object.assign(industry, dto);
    return this.industriesRepository.save(industry);
  }

  async remove(industryId: string): Promise<void> {
    const result = await this.industriesRepository.delete({ id: industryId });
    if (!result.affected) {
      throw new NotFoundException('Industry not found');
    }
  }
}