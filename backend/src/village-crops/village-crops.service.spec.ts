import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Test, TestingModule } from '@nestjs/testing';

import { VillageCrop } from './village-crop.entity';
import { VillageCropsService } from './village-crops.service';
import { VillagesService } from '../villages/villages.service';
import { CropsService } from '../crops/crops.service';
import { AuditService } from '../audit/audit.service';

describe('VillageCropsService', () => {
  let service: VillageCropsService;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    delete: jest.fn(),
  };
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

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should link a crop to a village', async () => {
    const link = { villageId: '1', cropId: '1', notes: null };
    mockVillagesService.findOne.mockResolvedValue({ id: '1' });
    mockCropsService.findOne.mockResolvedValue({ id: '1' });
    mockRepository.findOneBy.mockResolvedValue(null);
    mockRepository.create.mockReturnValue(link);
    mockRepository.save.mockResolvedValue(link);

    const result = await service.create('1', { cropId: '1' });

    expect(result).toEqual(link);
    expect(mockRepository.save).toHaveBeenCalled();
  });

  it('should throw 409 when already linked', async () => {
    mockVillagesService.findOne.mockResolvedValue({ id: '1' });
    mockCropsService.findOne.mockResolvedValue({ id: '1' });
    mockRepository.findOneBy.mockResolvedValue({ villageId: '1', cropId: '1' });

    await expect(service.create('1', { cropId: '1' })).rejects.toThrow(
      ConflictException,
    );
    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it('should throw 404 when the crop is missing', async () => {
    mockVillagesService.findOne.mockResolvedValue({ id: '1' });
    mockCropsService.findOne.mockRejectedValue(
      new NotFoundException('Crop not found'),
    );

    await expect(service.create('1', { cropId: '999' })).rejects.toThrow(
      NotFoundException,
    );
    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it('should return crops of a village', async () => {
    const links = [{ villageId: '1', cropId: '1' }];
    mockVillagesService.findOne.mockResolvedValue({ id: '1' });
    mockRepository.find.mockResolvedValue(links);

    expect(await service.findByVillage('1')).toEqual(links);
  });

  it('should remove a link', async () => {
    mockRepository.delete.mockResolvedValue({ affected: 1 });

    await service.remove('1', '1');

    expect(mockRepository.delete).toHaveBeenCalledWith({
      villageId: '1',
      cropId: '1',
    });
  });

  it('should throw 404 when removing a missing link', async () => {
    mockRepository.delete.mockResolvedValue({ affected: 0 });

    await expect(service.remove('1', '999')).rejects.toThrow(NotFoundException);
  });

  it('should write an audit log when a crop is linked', async () => {
    const link = { villageId: '1', cropId: '1', notes: null };
    mockVillagesService.findOne.mockResolvedValue({ id: '1' });
    mockCropsService.findOne.mockResolvedValue({ id: '1' });
    mockRepository.findOneBy.mockResolvedValue(null);
    mockRepository.create.mockReturnValue(link);
    mockRepository.save.mockResolvedValue(link);

    await service.create('1', { cropId: '1' }, '5');

    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: '5',
        entityType: 'village_crops',
        entityId: '1',
        action: 'CREATE',
      }),
      expect.anything(),
    );
  });
});