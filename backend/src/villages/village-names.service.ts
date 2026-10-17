
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { VillageName } from './village-name.entity';
import { Village } from './village.entity';
import { CreateVillageNameDto } from './dto/create-village-name.dto';
import { UpdateVillageNameDto } from './dto/update-village-name.dto';

@Injectable()
export class VillageNamesService {
  constructor(
    @InjectRepository(VillageName)
    private readonly namesRepository: Repository<VillageName>,

    @InjectRepository(Village)
    private readonly villagesRepository: Repository<Village>,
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

    const name = this.namesRepository.create({
      villageId,
      name: dto.name,
      languageCode: dto.languageCode ?? null,
      nameType: dto.nameType,
      validFromYear: dto.validFromYear ?? null,
      validToYear: dto.validToYear ?? null,
      referenceId: dto.referenceId ?? null,
    });

    return this.namesRepository.save(name);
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

    Object.assign(name, dto);

    return this.namesRepository.save(name);
  }

  // Delete a village name
  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.namesRepository.delete(id);
  }
}
