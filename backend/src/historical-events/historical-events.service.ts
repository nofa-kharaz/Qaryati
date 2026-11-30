
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { HistoricalEvent } from './historical-event.entity';
import { CreateHistoricalEventDto } from './dto/create-historical-event.dto';
import { AuditService } from '../audit/audit.service';
import { UpdateHistoricalEventDto } from './dto/update-historical-event.dto';

@Injectable()
export class HistoricalEventsService {
  constructor(
    @InjectRepository(HistoricalEvent)
    private readonly eventRepository: Repository<HistoricalEvent>,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  // CREATE: Add a historical event
  async create(
    villageId: string,
    dto: CreateHistoricalEventDto,
  ): Promise<HistoricalEvent> {
    if (
      dto.startYear != null &&
      dto.endYear != null &&
      dto.endYear < dto.startYear
    ) {
      throw new BadRequestException(
        'End year cannot be before start year',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      // Check if the village exists
      const villages = await manager.query(
        'SELECT id FROM villages WHERE id = ? AND deleted_at IS NULL LIMIT 1',
        [villageId],
      );

      if (villages.length === 0) {
        throw new NotFoundException('Village not found');
      }

      // Check the reference if provided
      if (dto.referenceId) {
        const references = await manager.query(
          'SELECT id FROM `references` WHERE id = ? LIMIT 1',
          [dto.referenceId],
        );

        if (references.length === 0) {
          throw new NotFoundException('Reference not found');
        }
      }

      const repository = manager.getRepository(HistoricalEvent);

      const event = repository.create({
        villageId,
        title: dto.title,
        description: dto.description,
        startYear: dto.startYear ?? null,
        endYear: dto.endYear ?? null,
        periodLabel: dto.periodLabel ?? null,
        referenceId: dto.referenceId ?? null,
      });

      const savedEvent = await repository.save(event);

      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'historical_events',
          entityId: savedEvent.id,
          action: 'CREATE',
          changeDetails: {
            before: null,
            after: savedEvent,
          },
        },
        manager,
      );

      return savedEvent;
    });
  }

  // READ: Get all events for a village
  async findByVillage(
    villageId: string,
  ): Promise<HistoricalEvent[]> {
    return this.eventRepository.find({
      where: { villageId },
      order: {
        startYear: 'ASC',
        id: 'ASC',
      },
    });
  }
  
  // UPDATE: Edit a historical event
  async update(
  eventId: string,
  dto: UpdateHistoricalEventDto,
): Promise<HistoricalEvent> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(HistoricalEvent);

      const event = await repository.findOneBy({ id: eventId });

      if (!event) {
        throw new NotFoundException('Historical event not found');
      }

      const before = { ...event };

      const startYear = dto.startYear ?? event.startYear;
      const endYear = dto.endYear ?? event.endYear;

      if (
        startYear != null &&
        endYear != null &&
        endYear < startYear
      ) {
        throw new BadRequestException(
          'End year cannot be before start year',
        );
      }

      if (dto.referenceId) {
        const references = await manager.query(
          'SELECT id FROM `references` WHERE id = ? LIMIT 1',
          [dto.referenceId],
        );

        if (references.length === 0) {
          throw new NotFoundException('Reference not found');
        }
      }

      if (dto.title !== undefined) {
        event.title = dto.title;
      }

      if (dto.description !== undefined) {
        event.description = dto.description;
      }

      if (dto.startYear !== undefined) {
        event.startYear = dto.startYear;
      }

      if (dto.endYear !== undefined) {
        event.endYear = dto.endYear;
      }

      if (dto.periodLabel !== undefined) {
        event.periodLabel = dto.periodLabel;
      }

      if (dto.referenceId !== undefined) {
        event.referenceId = dto.referenceId;
      }

      const savedEvent = await repository.save(event);

      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'historical_events',
          entityId: savedEvent.id,
          action: 'UPDATE',
          changeDetails: {
            before,
            after: savedEvent,
          },
        },
        manager,
      );

      return savedEvent;
    });
  }

  // DELETE: Remove a historical event
  async remove(eventId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(HistoricalEvent);

      const event = await repository.findOneBy({ id: eventId });

      if (!event) {
        throw new NotFoundException('Historical event not found');
      }

      const before = { ...event };
      const savedEventId = event.id;

      await repository.remove(event);

      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'historical_events',
          entityId: savedEventId,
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
