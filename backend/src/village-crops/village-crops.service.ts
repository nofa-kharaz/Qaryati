import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VillageCrop } from './village-crop.entity';
import { CreateVillageCropDto } from './dto/create-village-crop.dto';
import { VillagesService } from '../villages/villages.service';
import { CropsService } from '../crops/crops.service';

@Injectable()
export class VillageCropsService {
  constructor(
    @InjectRepository(VillageCrop)
    private readonly villageCropsRepository: Repository<VillageCrop>,
    private readonly villagesService: VillagesService,
    private readonly cropsService: CropsService,
  ) {}

  async findByVillage(villageId: string): Promise<VillageCrop[]> {
    await this.villagesService.findOne(villageId);
    return this.villageCropsRepository.find({ where: { villageId } });
  }

  async create(
    villageId: string,
    dto: CreateVillageCropDto,
  ): Promise<VillageCrop> {
    await this.villagesService.findOne(villageId);
    await this.cropsService.findOne(dto.cropId);

    const existing = await this.villageCropsRepository.findOneBy({
      villageId,
      cropId: dto.cropId,
    });
    if (existing) {
      throw new ConflictException('Crop already linked to this village');
    }

    const link = this.villageCropsRepository.create({
      villageId,
      cropId: dto.cropId,
      notes: dto.notes ?? null,
    });
    return this.villageCropsRepository.save(link);
  }

  async remove(villageId: string, cropId: string): Promise<void> {
    const result = await this.villageCropsRepository.delete({
      villageId,
      cropId,
    });
    if (!result.affected) {
      throw new NotFoundException('Link not found');
    }
  }
}