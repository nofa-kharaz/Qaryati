import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Crop } from './crop.entity';
import { CreateCropDto } from './dto/create-crop.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class CropsService {
  constructor(
    @InjectRepository(Crop)
    private readonly cropsRepository: Repository<Crop>,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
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
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Crop);
      const existing = await repository.findOneBy({ nameAr: dto.nameAr });
      if (existing) {
        throw new ConflictException('Crop already exists');
      }
      const saved = await repository.save(repository.create(dto));

      await this.auditService.logChange(
        {
          actorId,
          entityType: 'crops',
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
    id: string,
    dto: Partial<CreateCropDto>,
    actorId: string | null = null,
  ): Promise<Crop> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Crop);
      const crop = await repository.findOneBy({ id });
      if (!crop) {
        throw new NotFoundException('Crop not found');
      }
      const before = { ...crop };
      Object.assign(crop, dto);
      const saved = await repository.save(crop);

      await this.auditService.logChange(
        {
          actorId,
          entityType: 'crops',
          entityId: id,
          action: 'UPDATE',
          changeDetails: { before, after: saved },
        },
        manager,
      );
      return saved;
    });
  }

  async remove(id: string, actorId: string | null = null): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const result = await manager.getRepository(Crop).delete({ id });
      if (!result.affected) {
        throw new NotFoundException('Crop not found');
      }

      await this.auditService.logChange(
        {
          actorId,
          entityType: 'crops',
          entityId: id,
          action: 'DELETE',
          changeDetails: { before: { id }, after: null },
        },
        manager,
      );
    });
  }
}