
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Landmark } from './landmark.entity';
import { CreateLandmarkDto } from './dto/create-landmark.dto';
import { AuditService } from '../audit/audit.service';

import { UpdateLandmarkDto } from './dto/update-landmark.dto';


@Injectable()
export class LandmarksService {
  constructor(
    @InjectRepository(Landmark)
    private readonly landmarkRepository: Repository<Landmark>,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  // CREATE: Add a landmark to a village
  async create(
    villageId: string,
    dto: CreateLandmarkDto,
  ): Promise<Landmark> {
    return this.dataSource.transaction(async (manager) => {

      // Check if the village exists
      const villages = await manager.query(
        'SELECT id FROM villages WHERE id = ? AND deleted_at IS NULL LIMIT 1',
        [villageId],
      );

      if (villages.length === 0) {
        throw new NotFoundException('Village not found');
      }

      // Check if the reference exists
      if (dto.referenceId) {
        const references = await manager.query(
          'SELECT id FROM `references` WHERE id = ? LIMIT 1',
          [dto.referenceId],
        );

        if (references.length === 0) {
          throw new NotFoundException('Reference not found');
        }
      }

      const repository = manager.getRepository(Landmark);

      // Create the landmark
      const landmark = repository.create({
        villageId,
        name: dto.name,
        type: dto.type,
        description: dto.description ?? null,
        locationDescription: dto.locationDescription ?? null,
        referenceId: dto.referenceId ?? null,
      });

      const savedLandmark = await repository.save(landmark);

      // Record the change in Audit Logs
      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'landmarks',
          entityId: savedLandmark.id,
          action: 'CREATE',
          changeDetails: {
            before: null,
            after: savedLandmark,
          },
        },
        manager,
      );

      return savedLandmark;
    });
  }

  // READ: Get all landmarks for a village
  async findByVillage(
    villageId: string,
  ): Promise<Landmark[]> {
    return this.landmarkRepository.find({
      where: { villageId },
      order: {
        name: 'ASC',
        id: 'ASC',
      },
    });
  }
  
  // UPDATE: Edit a landmark
  
async update(
  landmarkId: string,
  dto: UpdateLandmarkDto,
): Promise<Landmark> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Landmark);

      const landmark = await repository.findOneBy({
        id: landmarkId,
      });

      if (!landmark) {
        throw new NotFoundException('Landmark not found');
      }

      const before = { ...landmark };

      // Validate the reference if provided
      if (dto.referenceId) {
        const references = await manager.query(
          'SELECT id FROM `references` WHERE id = ? LIMIT 1',
          [dto.referenceId],
        );

        if (references.length === 0) {
          throw new NotFoundException('Reference not found');
        }
      }

      if (dto.name !== undefined) {
        landmark.name = dto.name;
      }

      if (dto.type !== undefined) {
        landmark.type = dto.type;
      }

      if (dto.description !== undefined) {
        landmark.description = dto.description;
      }

      if (dto.locationDescription !== undefined) {
        landmark.locationDescription = dto.locationDescription;
      }

      if (dto.referenceId !== undefined) {
        landmark.referenceId = dto.referenceId;
      }

      const savedLandmark = await repository.save(landmark);

      // Record UPDATE in Audit Logs
      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'landmarks',
          entityId: savedLandmark.id,
          action: 'UPDATE',
          changeDetails: {
            before,
            after: savedLandmark,
          },
        },
        manager,
      );

      return savedLandmark;
    });
  }

  // DELETE: Remove a landmark
  async remove(landmarkId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Landmark);

      const landmark = await repository.findOneBy({
        id: landmarkId,
      });

      if (!landmark) {
        throw new NotFoundException('Landmark not found');
      }

      const before = { ...landmark };
      const savedLandmarkId = landmark.id;

      await repository.remove(landmark);

      // Record DELETE in Audit Logs
      await this.auditService.logChange(
        {
          actorId: null,
          entityType: 'landmarks',
          entityId: savedLandmarkId,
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
