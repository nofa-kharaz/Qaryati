import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Crop } from './crop.entity';
import { CreateCropDto } from './dto/create-crop.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class CropsService {
  constructor(
    @InjectRepository(Crop)
    private readonly cropsRepository: Repository<Crop>,
    private readonly auditService: AuditService,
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

  async create(
    dto: CreateCropDto,
    actorId: string | null = null,
  ): Promise<Crop> {
    const existing = await this.cropsRepository.findOneBy({
      nameAr: dto.nameAr,
    });
    if (existing) {
      throw new ConflictException('Crop already exists');
    }
    const crop = this.cropsRepository.create(dto);
    const saved = await this.cropsRepository.save(crop);

    await this.auditService.logChange({
      actorId,
      entityType: 'crops',
      entityId: saved.id,
      action: 'CREATE',
      changeDetails: { before: null, after: saved },
    });
    return saved;
  }

  async update(
    id: string,
    dto: Partial<CreateCropDto>,
    actorId: string | null = null,
  ): Promise<Crop> {
    const crop = await this.findOne(id);
    const before = { ...crop };
    Object.assign(crop, dto);
    const saved = await this.cropsRepository.save(crop);

    await this.auditService.logChange({
      actorId,
      entityType: 'crops',
      entityId: id,
      action: 'UPDATE',
      changeDetails: { before, after: saved },
    });
    return saved;
  }

  async remove(id: string, actorId: string | null = null): Promise<void> {
    const result = await this.cropsRepository.delete({ id });
    if (!result.affected) {
      throw new NotFoundException('Crop not found');
    }

    await this.auditService.logChange({
      actorId,
      entityType: 'crops',
      entityId: id,
      action: 'DELETE',
      changeDetails: { before: { id }, after: null },
    });
  }
}