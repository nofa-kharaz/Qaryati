import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Test, TestingModule } from '@nestjs/testing';

import { Crop } from './crop.entity';
import { CropsService } from './crops.service';
import { AuditService } from '../audit/audit.service';

describe('CropsService', () => {
  let service: CropsService;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    delete: jest.fn(),
  };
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
        CropsService,
        { provide: getRepositoryToken(Crop), useValue: mockRepository },
        { provide: AuditService, useValue: mockAuditService },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<CropsService>(CropsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a crop', async () => {
    const dto = { nameAr: 'زيتون', nameEn: 'Olive' };
    const crop = { id: '1', ...dto };

    mockRepository.findOneBy.mockResolvedValue(null);
    mockRepository.create.mockReturnValue(crop);
    mockRepository.save.mockResolvedValue(crop);

    const result = await service.create(dto);

    expect(result).toEqual(crop);
    expect(mockRepository.save).toHaveBeenCalled();
  });

  it('should throw 409 when the crop already exists', async () => {
    mockRepository.findOneBy.mockResolvedValue({ id: '1', nameAr: 'زيتون' });

    await expect(service.create({ nameAr: 'زيتون' })).rejects.toThrow(
      ConflictException,
    );
    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it('should return all crops', async () => {
    const crops = [{ id: '1', nameAr: 'زيتون' }];
    mockRepository.find.mockResolvedValue(crops);

    expect(await service.findAll()).toEqual(crops);
  });

  it('should throw 404 when a crop is missing', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne('999')).rejects.toThrow(NotFoundException);
  });

  it('should update a crop', async () => {
    const crop = { id: '1', nameAr: 'زيتون' };
    mockRepository.findOneBy.mockResolvedValue(crop);
    mockRepository.save.mockImplementation((c) => Promise.resolve(c));

    const result = await service.update('1', { nameEn: 'Olive' });

    expect(result.nameEn).toBe('Olive');
  });

  it('should delete a crop', async () => {
    mockRepository.delete.mockResolvedValue({ affected: 1 });

    await service.remove('1');

    expect(mockRepository.delete).toHaveBeenCalledWith({ id: '1' });
  });

  it('should throw 404 when deleting a missing crop', async () => {
    mockRepository.delete.mockResolvedValue({ affected: 0 });

    await expect(service.remove('999')).rejects.toThrow(NotFoundException);
  });

  it('should write an audit log when a crop is created', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);
    mockRepository.create.mockReturnValue({ nameAr: 'لوز' });
    mockRepository.save.mockResolvedValue({ id: '3', nameAr: 'لوز' });

    await service.create({ nameAr: 'لوز' }, '5');

    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: '5',
        entityType: 'crops',
        entityId: '3',
        action: 'CREATE',
      }),
      expect.anything(),
    );
  });
});