
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Heritage } from './heritage.entity';
import { CreateHeritageDto } from './dto/create-heritage.dto';
import { UpdateHeritageDto } from './dto/update-heritage.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class HeritageService {
  constructor(
    @InjectRepository(Heritage)
    private readonly heritageRepository: Repository<Heritage>,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  // CREATE
  async create(
    villageId: string,
    dto: CreateHeritageDto,
  ): Promise<Heritage> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Heritage);

      // Check village
      const villages = await manager.query(
        'SELECT id FROM villages WHERE id = ? AND deleted_at IS NULL LIMIT 1',
        [villageId],
      );

      if (villages.length === 0) {
        throw new NotFoundException('Village not found');
      }

      // Check reference
      if (dto.referenceId != null) {
        const references = await manager.query(
          'SELECT id FROM `references` WHERE id = ? LIMIT 1',
          [dto.referenceId],
        );

        if (references.length === 0) {
          throw new NotFoundException('Reference not found');
        }
      }

      const record = repository.create({
        villageId,
        name: dto.name,
        category: dto.category,
        description: dto.description,
        referenceId: dto.referenceId ?? null,
      });

      const saved = await repository.save(record);

      // Audit CREATE
      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'heritage_items',
          entityId: saved.id,
          action: 'CREATE',
          changeDetails: {
            before: null,
            after: {
              id: saved.id,
              villageId: saved.villageId,
              name: saved.name,
              category: saved.category,
              description: saved.description,
              referenceId: saved.referenceId,
            },
          },
        },
        manager,
      );

      return saved;
    });
  }

  // READ
  async findByVillage(villageId: string): Promise<Heritage[]> {
    return this.heritageRepository.find({
      where: { villageId },
      order: {
        name: 'ASC',
        id: 'ASC',
      },
    });
  }

  // UPDATE
  async update(
    heritageId: string,
    dto: UpdateHeritageDto,
  ): Promise<Heritage> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Heritage);

      const record = await repository.findOneBy({
        id: heritageId,
      });

      if (!record) {
        throw new NotFoundException('Heritage item not found');
      }

      // Check new reference
      if (dto.referenceId != null) {
        const references = await manager.query(
          'SELECT id FROM `references` WHERE id = ? LIMIT 1',
          [dto.referenceId],
        );

        if (references.length === 0) {
          throw new NotFoundException('Reference not found');
        }
      }

      const before = {
        name: record.name,
        category: record.category,
        description: record.description,
        referenceId: record.referenceId,
      };

      // Apply changes
      if (dto.name !== undefined) {
        record.name = dto.name;
      }

      if (dto.category !== undefined) {
        record.category = dto.category;
      }

      if (dto.description !== undefined) {
        record.description = dto.description;
      }

      if (dto.referenceId !== undefined) {
        record.referenceId = dto.referenceId;
      }

      const updated = await repository.save(record);

      // Audit UPDATE
      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'heritage_items',
          entityId: updated.id,
          action: 'UPDATE',
          changeDetails: {
            before,
            after: {
              name: updated.name,
              category: updated.category,
              description: updated.description,
              referenceId: updated.referenceId,
            },
          },
        },
        manager,
      );

      return updated;
    });
  }

  // DELETE
  async remove(heritageId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Heritage);

      const record = await repository.findOneBy({
        id: heritageId,
      });

      if (!record) {
        throw new NotFoundException('Heritage item not found');
      }

      const deletedId = record.id;

      const before = {
        name: record.name,
        category: record.category,
        description: record.description,
        referenceId: record.referenceId,
      };

      await repository.remove(record);

      // Audit DELETE
      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'heritage_items',
          entityId: deletedId,
          action: 'DELETE',
          changeDetails: {
            before,
            after: null,
          },
        },
        manager,
      );
    });
  }
}
