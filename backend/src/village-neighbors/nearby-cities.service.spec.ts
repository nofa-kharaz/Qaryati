import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Test, TestingModule } from '@nestjs/testing';

import { NearbyCity } from './nearby-city.entity';
import { NearbyCitiesService } from './nearby-cities.service';
import { VillagesService } from '../villages/villages.service';
import { AuditService } from '../audit/audit.service';

describe('NearbyCitiesService', () => {
  let service: NearbyCitiesService;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    delete: jest.fn(),
  };
  const mockVillagesService = { findOne: jest.fn() };
  const mockAuditService = { logChange: jest.fn() };
  const mockDataSource = {
    transaction: jest.fn((work: (manager: unknown) => unknown) =>
      work({ getRepository: () => mockRepository }),
    ),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NearbyCitiesService,
        { provide: getRepositoryToken(NearbyCity), useValue: mockRepository },
        { provide: VillagesService, useValue: mockVillagesService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<NearbyCitiesService>(NearbyCitiesService);
  });

  it('should add a nearby city and write an audit log', async () => {
    mockVillagesService.findOne.mockResolvedValue({ id: '1' });
    mockRepository.create.mockImplementation((c) => c);
    mockRepository.save.mockResolvedValue({ id: '3', nameAr: 'نابلس' });

    const result = await service.add('1', { nameAr: 'نابلس' }, '5');

    expect(result.id).toBe('3');
    expect(mockAuditService.logChange).toHaveBeenCalled();
  });

  it('should not add a city to a missing village', async () => {
    mockVillagesService.findOne.mockRejectedValue(
      new NotFoundException('Village not found'),
    );

    await expect(service.add('999', { nameAr: 'نابلس' })).rejects.toThrow(
      NotFoundException,
    );
    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it('should throw 404 when removing a missing city', async () => {
    mockRepository.delete.mockResolvedValue({ affected: 0 });

    await expect(service.remove('1', '999')).rejects.toThrow(NotFoundException);
  });
});