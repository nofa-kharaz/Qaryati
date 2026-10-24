import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Crop } from './crop.entity';
import { CreateCropDto } from './dto/create-crop.dto';

@Injectable()
export class CropsService {
  constructor(
    @InjectRepository(Crop)
    private readonly cropsRepository: Repository<Crop>,
  ) {}

  findAll(): Promise<Crop[]> {
    return this.cropsRepository.find({ order: { nameAr: 'ASC' } });
  }

  async findOne(id: string): Promise<Crop> {
    const crop = await this.cropsRepository.findOneBy({ id });
    if (!crop) {
      throw new NotFoundException('Crop not found');
    }
    return crop;
  }

  async create(dto: CreateCropDto): Promise<Crop> {
    const existing = await this.cropsRepository.findOneBy({
      nameAr: dto.nameAr,
    });
    if (existing) {
      throw new ConflictException('Crop already exists');
    }
    const crop = this.cropsRepository.create(dto);
    return this.cropsRepository.save(crop);
  }

  async update(id: string, dto: Partial<CreateCropDto>): Promise<Crop> {
    const crop = await this.findOne(id);
    Object.assign(crop, dto);
    return this.cropsRepository.save(crop);
  }

  async remove(id: string): Promise<void> {
    const result = await this.cropsRepository.delete({ id });
    if (!result.affected) {
      throw new NotFoundException('Crop not found');
    }
  }
}