
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { IsNull } from 'typeorm';

import { Village } from './village.entity';
import { VillagesService } from './villages.service';

describe('VillagesService', () => {
  let service: VillagesService;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    softDelete: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          VillagesService,
          {
            provide: getRepositoryToken(Village),
            useValue: mockRepository,
          },
        ],
      }).compile();

    service = module.get<VillagesService>(VillagesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a village', async () => {
    const dto = {
      nameAr: 'سبسطية',
      governorateId: '1',
    };

    const village = { id: '1', ...dto };

    mockRepository.create.mockReturnValue(village);
    mockRepository.save.mockResolvedValue(village);

    const result = await service.create(dto);

    expect(result).toEqual(village);
    expect(mockRepository.save).toHaveBeenCalled();
  });

  it('should return one village', async () => {
    const village = {
      id: '1',
      nameAr: 'سبسطية',
    };

    mockRepository.findOne.mockResolvedValue(village);

    const result = await service.findOne('1');

    expect(result).toEqual(village);
  });

  it('should throw 404 if village is missing', async () => {
    mockRepository.findOne.mockResolvedValue(null);

    await expect(service.findOne('999')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should soft delete a village', async () => {
    mockRepository.findOne.mockResolvedValue({
      id: '1',
      nameAr: 'سبسطية',
    });

    mockRepository.softDelete.mockResolvedValue({
      affected: 1,
    });

    await service.remove('1');

    expect(mockRepository.softDelete).toHaveBeenCalledWith('1');
  });
});
