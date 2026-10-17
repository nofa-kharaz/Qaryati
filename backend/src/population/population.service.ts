
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Population } from './population.entity';
import { AuditService } from '../audit/audit.service';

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
  ): Promise<Population> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Population);
const village = await manager.query(
  'SELECT id FROM villages WHERE id = ? LIMIT 1',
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

      const savedRecord = await repository.save(record);

      await this.auditService.logChange(
        {
          actorId: null,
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

      return savedRecord;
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
      Object.assign(record, data);

      const updatedRecord = await repository.save(record);

      await this.auditService.logChange(
        {
          actorId: null,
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

      return updatedRecord;
    });
  }

  // DELETE - Remove population record with Audit
  async remove(recordId: string): Promise<void> {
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

      await repository.remove(record);

      await this.auditService.logChange(
        {
          actorId: null,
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
      WHERE village_id = ?
      ORDER BY year, id
      `,
      [villageId],
    );
  }
}
