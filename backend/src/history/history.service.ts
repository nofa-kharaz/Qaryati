
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { History } from './history.entity';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class HistoryService {
  constructor(
    @InjectRepository(History)
    private readonly historyRepository: Repository<History>,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  // CREATE
  async create(
    villageId: string,
    overview: string,
    referenceId?: string,
  ): Promise<History> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(History);

      const villages = await manager.query(
        'SELECT id FROM villages WHERE id = ? AND deleted_at IS NULL LIMIT 1',
        [villageId],
      );

      if (villages.length === 0) {
        throw new NotFoundException('Village not found');
      }

      const existing = await repository.findOneBy({ villageId });

      if (existing) {
        throw new ConflictException(
          'History already exists for this village',
        );
      }

      if (referenceId !== undefined && referenceId !== null) {
        const references = await manager.query(
          'SELECT id FROM `references` WHERE id = ? LIMIT 1',
          [referenceId],
        );

        if (references.length === 0) {
          throw new NotFoundException('Reference not found');
        }
      }

      const record = repository.create({
        villageId,
        overview,
        referenceId: referenceId ?? null,
      });

      const saved = await repository.save(record);

      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'village_histories',
          entityId: saved.id,
          action: 'CREATE',
          changeDetails: {
            villageId: saved.villageId,
            overview: saved.overview,
            referenceId: saved.referenceId,
          },
        },
        manager,
      );

      return saved;
    });
  }

  // READ
  async findByVillage(villageId: string): Promise<History> {
    const history = await this.historyRepository.findOneBy({
      villageId,
    });

    if (!history) {
      throw new NotFoundException('History not found');
    }

    return history;
  }

  // UPDATE
  async update(
    villageId: string,
    data: {
      overview?: string;
      referenceId?: string | null;
    },
  ): Promise<History> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(History);

      const record = await repository.findOneBy({ villageId });

      if (!record) {
        throw new NotFoundException('History not found');
      }

      if (data.referenceId != null) {
        const references = await manager.query(
          'SELECT id FROM `references` WHERE id = ? LIMIT 1',
          [data.referenceId],
        );

        if (references.length === 0) {
          throw new NotFoundException('Reference not found');
        }
      }

      const before = {
        overview: record.overview,
        referenceId: record.referenceId,
      };

      Object.assign(record, data);

      const updated = await repository.save(record);

      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'village_histories',
          entityId: updated.id,
          action: 'UPDATE',
          changeDetails: {
            before,
            after: {
              overview: updated.overview,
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
  async remove(villageId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(History);

      const record = await repository.findOneBy({ villageId });

      if (!record) {
        throw new NotFoundException('History not found');
      }
const historyId = record.id;
      await repository.remove(record);

      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'village_histories',
          entityId: historyId,
          action: 'DELETE',
          changeDetails: {
            before: {
              overview: record.overview,
              referenceId: record.referenceId,
            },
          },
        },
        manager,
      );
    });
  }
}
