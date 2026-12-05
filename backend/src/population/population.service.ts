import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Population, PopulationStatus } from './population.entity';
import { AuditService } from '../audit/audit.service';

function isDuplicateEntry(error: unknown): boolean {
  const e = error as {
    code?: string;
    errno?: number;
    driverError?: { code?: string; errno?: number };
  };
  return (
    e?.code === 'ER_DUP_ENTRY' ||
    e?.driverError?.code === 'ER_DUP_ENTRY' ||
    e?.errno === 1062 ||
    e?.driverError?.errno === 1062
  );
}

const DUPLICATE_MESSAGE =
  'A population record for this village, year and reference already exists';

@Injectable()
export class PopulationService {
  constructor(
    @InjectRepository(Population)
    private readonly populationRepository: Repository<Population>,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  // CREATE - Add population record with Audit
  async create(
    villageId: string,
    year: number,
    population: number,
    referenceId: string,
    actorId: string | null = null,
  ): Promise<Population> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Population);

      const village = await manager.query(
        'SELECT id FROM villages WHERE id = ? AND deleted_at IS NULL LIMIT 1',
        [villageId],
      );

      if (village.length === 0) {
        throw new NotFoundException('Village not found');
      }

      const reference = await manager.query(
        'SELECT id FROM `references` WHERE id = ? LIMIT 1',
        [referenceId],
      );

      if (reference.length === 0) {
        throw new NotFoundException('Reference not found');
      }

      const record = repository.create({
        villageId,
        year,
        population,
        referenceId,
      });

      let savedRecord: Population;
      try {
        savedRecord = await repository.save(record);
      } catch (error) {
        if (isDuplicateEntry(error)) {
          throw new ConflictException(DUPLICATE_MESSAGE);
        }
        throw error;
      }

      const records = await this.refreshStatuses(repository, villageId, year);

      await this.auditService.logChange(
        {
          actorId,
          entityType: 'population_records',
          entityId: savedRecord.id,
          action: 'CREATE',
          changeDetails: {
            year: savedRecord.year,
            population: savedRecord.population,
            referenceId: savedRecord.referenceId,
          },
        },
        manager,
      );

      return records.find((r) => r.id === savedRecord.id) ?? savedRecord;
    });
  }

  // READ - Get population records for a village
  async findByVillage(villageId: string): Promise<Population[]> {
    return this.populationRepository.find({
      where: { villageId },
      order: { year: 'ASC' },
    });
  }

  // UPDATE - Modify population record with Audit
  async update(
    recordId: string,
    data: Partial<
      Pick<Population, 'year' | 'population' | 'referenceId'>
    >,
    actorId: string | null = null,
  ): Promise<Population> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Population);

      const record = await repository.findOneBy({
        id: recordId,
      });

      if (!record) {
        throw new NotFoundException('Population record not found');
      }

      const previousValues = {
        year: record.year,
        population: record.population,
        referenceId: record.referenceId,
      };

      if (data.referenceId !== undefined) {
        const reference = await manager.query(
          'SELECT id FROM `references` WHERE id = ? LIMIT 1',
          [data.referenceId],
        );

        if (reference.length === 0) {
          throw new NotFoundException('Reference not found');
        }
      }

      const valueChanged =
        (data.year !== undefined && data.year !== record.year) ||
        (data.population !== undefined &&
          data.population !== record.population) ||
        (data.referenceId !== undefined &&
          data.referenceId !== record.referenceId);

      Object.assign(record, data);

      // A changed record must be verified again
      if (valueChanged) {
        this.clearVerification(record, 'PENDING');
      }

      let updatedRecord: Population;
      try {
        updatedRecord = await repository.save(record);
      } catch (error) {
        if (isDuplicateEntry(error)) {
          throw new ConflictException(DUPLICATE_MESSAGE);
        }
        throw error;
      }

      const records = await this.refreshStatuses(
        repository,
        record.villageId,
        record.year,
      );
      if (previousValues.year !== record.year) {
        await this.refreshStatuses(
          repository,
          record.villageId,
          previousValues.year,
        );
      }

      await this.auditService.logChange(
        {
          actorId,
          entityType: 'population_records',
          entityId: recordId,
          action: 'UPDATE',
          changeDetails: {
            before: previousValues,
            after: {
              year: updatedRecord.year,
              population: updatedRecord.population,
              referenceId: updatedRecord.referenceId,
            },
          },
        },
        manager,
      );

      return records.find((r) => r.id === updatedRecord.id) ?? updatedRecord;
    });
  }

  // DELETE - Remove population record with Audit
  async remove(
    recordId: string,
    actorId: string | null = null,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Population);

      const record = await repository.findOneBy({
        id: recordId,
      });

      if (!record) {
        throw new NotFoundException('Population record not found');
      }

      const deletedValues = {
        year: record.year,
        population: record.population,
        referenceId: record.referenceId,
      };

      const { villageId, year } = record;
      await repository.remove(record);
      await this.refreshStatuses(repository, villageId, year);

      await this.auditService.logChange(
        {
          actorId,
          entityType: 'population_records',
          entityId: recordId,
          action: 'DELETE',
          changeDetails: {
            before: deletedValues,
          },
        },
        manager,
      );
    });
  }

  // VERIFY - Only an admin can verify (or un-verify) a record
  async verify(
    recordId: string,
    status: 'VERIFIED' | 'PENDING',
    actorId: string | null = null,
  ): Promise<Population> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Population);
      const record = await repository.findOneBy({ id: recordId });

      if (!record) {
        throw new NotFoundException('Population record not found');
      }

      const previousStatus = record.status;

      if (status === 'VERIFIED') {
        // Only one value can be verified for the same village and year
        const sameYear = await repository.find({
          where: { villageId: record.villageId, year: record.year },
        });
        for (const other of sameYear) {
          if (
            other.status === 'VERIFIED' &&
            other.population !== record.population
          ) {
            this.clearVerification(other, 'PENDING');
            await repository.save(other);
          }
        }
        record.status = 'VERIFIED';
        record.verifiedBy = actorId;
        record.verifiedAt = new Date();
      } else {
        this.clearVerification(record, 'PENDING');
      }

      await repository.save(record);
      const records = await this.refreshStatuses(
        repository,
        record.villageId,
        record.year,
      );
      const result = records.find((r) => r.id === record.id) ?? record;

      await this.auditService.logChange(
        {
          actorId,
          entityType: 'population_records',
          entityId: recordId,
          action: 'UPDATE',
          changeDetails: {
            before: { status: previousStatus },
            after: { status: result.status },
          },
        },
        manager,
      );

      return result;
    });
  }

  private clearVerification(record: Population, status: PopulationStatus) {
    record.status = status;
    record.verifiedBy = null;
    record.verifiedAt = null;
  }

  // Conflict strategy: keep every record, never overwrite.
  // Different values for the same village and year are marked DISPUTED.
  private async refreshStatuses(
    repository: Repository<Population>,
    villageId: string,
    year: number,
  ): Promise<Population[]> {
    const records = await repository.find({ where: { villageId, year } });
    const verified = records.find((r) => r.status === 'VERIFIED');
    const conflicting = new Set(records.map((r) => r.population)).size > 1;

    for (const record of records) {
      if (record.status === 'VERIFIED') continue;

      const disputed = verified
        ? record.population !== verified.population
        : conflicting;
      const status: PopulationStatus = disputed ? 'DISPUTED' : 'PENDING';

      if (record.status !== status) {
        record.status = status;
        await repository.save(record);
      }
    }

    return records;
  }

  // POPULATION TRENDS - Using Raw SQL
  async getTrends(villageId: string) {
    return this.populationRepository.query(
      `
      SELECT
        year,
        population,
        population - LAG(population) OVER (
          ORDER BY year, id
        ) AS population_change
      FROM population_records
      WHERE village_id = ? AND status <> 'DISPUTED'
      ORDER BY year, id
      `,
      [villageId],
    );
  }
}