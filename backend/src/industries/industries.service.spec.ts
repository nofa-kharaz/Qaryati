import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Test, TestingModule } from '@nestjs/testing';

import { Industry } from './industry.entity';
import { IndustriesService } from './industries.service';
import { VillagesService } from '../villages/villages.service';
import { AuditService } from '../audit/audit.service';

describe('IndustriesService', () => {
  let service: IndustriesService;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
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
        IndustriesService,
        { provide: getRepositoryToken(Industry), useValue: mockRepository },
        { provide: VillagesService, useValue: mockVillagesService },
        { provide: AuditService, useValue: mockAuditService },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<IndustriesService>(IndustriesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create an industry for an existing village', async () => {
    const dto = { name: 'صابون', type: 'craft' };
    const industry = { id: '1', villageId: '1', ...dto };
    mockVillagesService.findOne.mockResolvedValue({ id: '1' });
    mockRepository.create.mockReturnValue(industry);
    mockRepository.save.mockResolvedValue(industry);

    expect(await service.create('1', dto)).toEqual(industry);
    expect(mockRepository.save).toHaveBeenCalled();
  });

  it('should throw 404 when the village is missing', async () => {
    mockVillagesService.findOne.mockRejectedValue(
      new NotFoundException('Village not found'),
    );

    await expect(
      service.create('999', { name: 'x', type: 'craft' }),
    ).rejects.toThrow(NotFoundException);
    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it('should return industries of a village', async () => {
    const list = [{ id: '1', villageId: '1', name: 'صابون' }];
    mockVillagesService.findOne.mockResolvedValue({ id: '1' });
    mockRepository.find.mockResolvedValue(list);

    expect(await service.findByVillage('1')).toEqual(list);
  });

  it('should update an industry', async () => {
    mockRepository.findOneBy.mockResolvedValue({ id: '1', name: 'صابون' });
    mockRepository.save.mockImplementation((i) => Promise.resolve(i));

    const result = await service.update('1', { name: 'تطريز' });

    expect(result.name).toBe('تطريز');
  });

  it('should throw 404 when updating a missing industry', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(service.update('999', { name: 'x' })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should delete an industry', async () => {
    mockRepository.delete.mockResolvedValue({ affected: 1 });

    await service.remove('1');

    expect(mockRepository.delete).toHaveBeenCalledWith({ id: '1' });
  });

  it('should throw 404 when deleting a missing industry', async () => {
    mockRepository.delete.mockResolvedValue({ affected: 0 });

    await expect(service.remove('999')).rejects.toThrow(NotFoundException);
  });

  it('should write an audit log when an industry is created', async () => {
    const dto = { name: 'صابون', type: 'craft' };
    mockVillagesService.findOne.mockResolvedValue({ id: '1' });
    mockRepository.create.mockReturnValue({ ...dto, villageId: '1' });
    mockRepository.save.mockResolvedValue({ id: '9', villageId: '1', ...dto });

    await service.create('1', dto, '5');

    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: '5',
        entityType: 'industries',
        entityId: '9',
        action: 'CREATE',
      }),
      expect.anything(),
    );
  });
});