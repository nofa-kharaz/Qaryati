
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Governorate } from './governorate.entity';

@Injectable()
export class GovernoratesService {
  constructor(
    @InjectRepository(Governorate)
    private readonly governoratesRepository: Repository<Governorate>,
  ) {}

  async findAll(): Promise<Governorate[]> {
    return this.governoratesRepository.find({
      order: { nameAr: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Governorate> {
    const governorate = await this.governoratesRepository.findOne({
      where: { id },
    });

    if (!governorate) {
      throw new NotFoundException('Governorate not found');
    }

    return governorate;
  }
}
