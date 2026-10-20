import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Facility } from './facility.entity';
import { CreateFacilityDto } from './dto/create-facility.dto';
import { VillagesService } from '../villages/villages.service';

@Injectable()
export class FacilitiesService {
  constructor(
    @InjectRepository(Facility)
    private readonly facilitiesRepository: Repository<Facility>,
    private readonly villagesService: VillagesService,
  ) {}

  async findByVillage(villageId: string): Promise<Facility[]> {
    await this.villagesService.findOne(villageId);
    return this.facilitiesRepository.find({ where: { villageId } });
  }

  async create(villageId: string, dto: CreateFacilityDto): Promise<Facility> {
    await this.villagesService.findOne(villageId);
    const facility = this.facilitiesRepository.create({ ...dto, villageId });
    return this.facilitiesRepository.save(facility);
  }

  async update(
    facilityId: string,
    dto: Partial<CreateFacilityDto>,
  ): Promise<Facility> {
    const facility = await this.facilitiesRepository.findOneBy({
      id: facilityId,
    });
    if (!facility) {
      throw new NotFoundException('Facility not found');
    }
    Object.assign(facility, dto);
    return this.facilitiesRepository.save(facility);
  }

  async remove(facilityId: string): Promise<void> {
    const result = await this.facilitiesRepository.delete({ id: facilityId });
    if (!result.affected) {
      throw new NotFoundException('Facility not found');
    }
  }
}