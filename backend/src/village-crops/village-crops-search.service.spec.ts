import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Test, TestingModule } from '@nestjs/testing';

import { VillageCrop } from './village-crop.entity';
import { VillageCropsService } from './village-crops.service';
import { VillagesService } from '../villages/villages.service';
import { CropsService } from '../crops/crops.service';
import { AuditService } from '../audit/audit.service';

describe('VillageCropsService - search by crop', () => {
  let service: VillageCropsService;

  const qb = {
    innerJoin: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    clone: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    offset: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    getRawOne: jest.fn(),
    getRawMany: jest.fn(),
  };
  const mockRepository = { createQueryBuilder: jest.fn() };
  const mockVillagesService = { findOne: jest.fn() };
  const mockCropsService = { findOne: jest.fn() };
  const mockAuditService = { logChange: jest.fn() };
  const mockDataSource = {
    transaction: jest.fn((work: (manager: unknown) => unknown) =>
      work({ getRepository: () => mockRepository }),
    ),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockRepository.createQueryBuilder.mockReturnValue(qb);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VillageCropsService,
        { provide: getRepositoryToken(VillageCrop), useValue: mockRepository },
        { provide: VillagesService, useValue: mockVillagesService },
        { provide: CropsService, useValue: mockCropsService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<VillageCropsService>(VillageCropsService);
  });

  it('should return villages with pagination meta', async () => {
    mockCropsService.findOne.mockResolvedValue({ id: '1' });
    qb.getRawOne.mockResolvedValue({ total: '1' });
    qb.getRawMany.mockResolvedValue([
      { id: '1', nameAr: 'بيتا', nameEn: 'Beita' },
    ]);

    const result = await service.findVillagesByCrop('1', {
      page: 1,
      limit: 5,
    });

    expect(result).toEqual({
      data: [{ id: '1', nameAr: 'بيتا', nameEn: 'Beita' }],
      meta: { page: 1, limit: 5, total: 1 },
    });
  });

  it('should use default page and limit', async () => {
    mockCropsService.findOne.mockResolvedValue({ id: '1' });
    qb.getRawOne.mockResolvedValue({ total: '0' });
    qb.getRawMany.mockResolvedValue([]);

    const result = await service.findVillagesByCrop('1', {});

    expect(result.meta).toEqual({ page: 1, limit: 10, total: 0 });
    expect(qb.offset).toHaveBeenCalledWith(0);
    expect(qb.limit).toHaveBeenCalledWith(10);
  });

  it('should throw 404 when the crop is missing', async () => {
    mockCropsService.findOne.mockRejectedValue(
      new NotFoundException('Crop not found'),
    );

    await expect(service.findVillagesByCrop('999', {})).rejects.toThrow(
      NotFoundException,
    );
    expect(mockRepository.createQueryBuilder).not.toHaveBeenCalled();
  });
});