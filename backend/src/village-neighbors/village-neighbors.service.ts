import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, In, IsNull } from 'typeorm';

import { Village } from '../villages/village.entity';
import { VillageNeighbor } from './village-neighbor.entity';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class VillageNeighborsService {
  constructor(
    @InjectRepository(VillageNeighbor)
    private readonly neighborsRepository: Repository<VillageNeighbor>,

    @InjectRepository(Village)
    private readonly villagesRepository: Repository<Village>,

    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  private async checkVillage(id: string): Promise<void> {
    if (!/^[1-9]\d*$/.test(id)) {
      throw new BadRequestException('Invalid village ID');
    }

    const village = await this.villagesRepository.findOne({
      where: {
        id,
        deletedAt: IsNull(),
      },
    });

    if (!village) {
      throw new NotFoundException(
        `Village ${id} not found`,
      );
    }
  }

  private sortIds(id1: string, id2: string): [string, string] {
    const first = BigInt(id1);
    const second = BigInt(id2);

    return first < second
      ? [id1, id2]
      : [id2, id1];
  }

  async addNeighbor(
    villageId: string,
    nearbyVillageId: string,
  ) {
    await this.checkVillage(villageId);
    await this.checkVillage(nearbyVillageId);

    if (BigInt(villageId) === BigInt(nearbyVillageId)) {
      throw new BadRequestException(
        'A village cannot be its own neighbor',
      );
    }

    const [firstId, secondId] = this.sortIds(
      villageId,
      nearbyVillageId,
    );

    const existing = await this.neighborsRepository.findOne({
      where: {
        villageId: firstId,
        neighborVillageId: secondId,
      },
    });

    if (existing) {
      throw new ConflictException(
        'This neighbor relationship already exists',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(VillageNeighbor);

      const relation = repository.create({
        villageId: firstId,
        neighborVillageId: secondId,
      });

      const saved = await repository.save(relation);

      // Audit CREATE
      await this.auditService.logChange(
        {
          entityType: 'village_neighbors',
          entityId: firstId,
          action: 'CREATE',
          changeDetails: {
            before: null,
            after: {
              villageId: firstId,
              neighborVillageId: secondId,
            },
          },
        },
        manager,
      );

      return saved;
    });
  }

  async getNeighbors(villageId: string) {
    await this.checkVillage(villageId);

    const relations = await this.neighborsRepository.find({
      where: [
        { villageId },
        { neighborVillageId: villageId },
      ],
    });

    const neighborIds = relations.map((relation) =>
      relation.villageId === villageId
        ? relation.neighborVillageId
        : relation.villageId,
    );

    if (neighborIds.length === 0) {
      return [];
    }

    return this.villagesRepository.find({
      where: {
        id: In(neighborIds),
        deletedAt: IsNull(),
      },
      order: {
        nameAr: 'ASC',
      },
    });
  }

  async removeNeighbor(
    villageId: string,
    nearbyVillageId: string,
  ) {
    await this.checkVillage(villageId);
    await this.checkVillage(nearbyVillageId);

    if (BigInt(villageId) === BigInt(nearbyVillageId)) {
      throw new BadRequestException(
        'Invalid neighbor relationship',
      );
    }

    const [firstId, secondId] = this.sortIds(
      villageId,
      nearbyVillageId,
    );

    return this.dataSource.transaction(async (manager) => {
      const result = await manager
        .getRepository(VillageNeighbor)
        .delete({
          villageId: firstId,
          neighborVillageId: secondId,
        });

      if (!result.affected) {
        throw new NotFoundException(
          'Neighbor relationship not found',
        );
      }

      // Audit DELETE
      await this.auditService.logChange(
        {
          entityType: 'village_neighbors',
          entityId: firstId,
          action: 'DELETE',
          changeDetails: {
            before: {
              villageId: firstId,
              neighborVillageId: secondId,
            },
            after: null,
          },
        },
        manager,
      );

      return {
        message: 'Neighbor relationship removed successfully',
      };
    });
  }
}