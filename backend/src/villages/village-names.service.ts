import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { VillageName } from './village-name.entity';
import { Village } from './village.entity';
import { CreateVillageNameDto } from './dto/create-village-name.dto';
import { UpdateVillageNameDto } from './dto/update-village-name.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class VillageNamesService {
  constructor(
    @InjectRepository(VillageName)
    private readonly namesRepository: Repository<VillageName>,

    @InjectRepository(Village)
    private readonly villagesRepository: Repository<Village>,

    private readonly dataSource: DataSource,
    private readonly auditService: AuditService,
  ) {}

  // Check that the village exists and is active
  private async ensureVillageExists(villageId: string): Promise<void> {
    const village = await this.villagesRepository.findOneBy({
      id: villageId,
    });

    if (!village) {
      throw new NotFoundException('Village not found');
    }
  }

  // Validate historical year range
  private validateYears(
    from?: number | null,
    to?: number | null,
  ): void {
    if (from != null && to != null && from > to) {
      throw new BadRequestException(
        'validFromYear cannot be greater than validToYear',
      );
    }
  }

  // Add an alternative or historical village name
  async create(
    villageId: string,
    dto: CreateVillageNameDto,
  ): Promise<VillageName> {
    await this.ensureVillageExists(villageId);

    this.validateYears(dto.validFromYear, dto.validToYear);

    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(VillageName);

      const name = repository.create({
        villageId,
        name: dto.name,
        languageCode: dto.languageCode ?? null,
        nameType: dto.nameType,
        validFromYear: dto.validFromYear ?? null,
        validToYear: dto.validToYear ?? null,
        referenceId: dto.referenceId ?? null,
      });

      const saved = await repository.save(name);

      // Audit CREATE
      await this.auditService.logChange(
        {
          entityType: 'village_names',
          entityId: saved.id,
          action: 'CREATE',
          changeDetails: {
            before: null,
            after: saved,
          },
        },
        manager,
      );

      return saved;
    });
  }

  // Get all names of a village
  async findAll(villageId: string): Promise<VillageName[]> {
    await this.ensureVillageExists(villageId);

    return this.namesRepository.find({
      where: { villageId },
      order: { id: 'ASC' },
    });
  }

  // Get one village name
  async findOne(id: string): Promise<VillageName> {
    const name = await this.namesRepository.findOneBy({ id });

    if (!name) {
      throw new NotFoundException('Village name not found');
    }

    return name;
  }

  // Update a village name
  async update(
    id: string,
    dto: UpdateVillageNameDto,
  ): Promise<VillageName> {
    const name = await this.findOne(id);

    this.validateYears(
      dto.validFromYear ?? name.validFromYear,
      dto.validToYear ?? name.validToYear,
    );

    // Copy of the old values for the audit log
    const before = { ...name };

    Object.assign(name, dto);

    return this.dataSource.transaction(async (manager) => {
      const saved = await manager
        .getRepository(VillageName)
        .save(name);

      // Audit UPDATE
      await this.auditService.logChange(
        {
          entityType: 'village_names',
          entityId: saved.id,
          action: 'UPDATE',
          changeDetails: {
            before,
            after: saved,
          },
        },
        manager,
      );

      return saved;
    });
  }

  // Delete a village name
  async remove(id: string): Promise<void> {
    const name = await this.findOne(id);

    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(VillageName).delete(id);

      // Audit DELETE
      await this.auditService.logChange(
        {
          entityType: 'village_names',
          entityId: name.id,
          action: 'DELETE',
          changeDetails: {
            before: name,
            after: null,
          },
        },
        manager,
      );
    });
  }
}