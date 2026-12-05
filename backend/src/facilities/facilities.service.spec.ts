import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Test, TestingModule } from '@nestjs/testing';

import { Facility } from './facility.entity';
import { FacilitiesService } from './facilities.service';
import { VillagesService } from '../villages/villages.service';
import { AuditService } from '../audit/audit.service';

describe('FacilitiesService', () => {
  let service: FacilitiesService;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    delete: jest.fn(),
  };

  const mockVillagesService = {
    findOne: jest.fn(),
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
        FacilitiesService,
        {
          provide: getRepositoryToken(Facility),
          useValue: mockRepository,
        },
        {
          provide: VillagesService,
          useValue: mockVillagesService,
        },
        { provide: AuditService, useValue: mockAuditService },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<FacilitiesService>(FacilitiesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a facility for an existing village', async () => {
    const dto = { name: 'مدرسة بيتا', type: 'school' };
    const facility = { id: '1', villageId: '1', ...dto };

    mockVillagesService.findOne.mockResolvedValue({ id: '1' });
    mockRepository.create.mockReturnValue(facility);
    mockRepository.save.mockResolvedValue(facility);

    const result = await service.create('1', dto);

    expect(result).toEqual(facility);
    expect(mockRepository.save).toHaveBeenCalled();
  });

  it('should throw 404 when creating for a missing village', async () => {
    mockVillagesService.findOne.mockRejectedValue(
      new NotFoundException('Village not found'),
    );

    await expect(
      service.create('999', { name: 'مدرسة', type: 'school' }),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it('should return facilities of a village', async () => {
    const facilities = [{ id: '1', villageId: '1', name: 'عيادة' }];

    mockVillagesService.findOne.mockResolvedValue({ id: '1' });
    mockRepository.find.mockResolvedValue(facilities);

    const result = await service.findByVillage('1');

    expect(result).toEqual(facilities);
  });

  it('should update a facility', async () => {
    const facility = { id: '1', villageId: '1', name: 'مدرسة', type: 'school' };

    mockRepository.findOneBy.mockResolvedValue(facility);
    mockRepository.save.mockImplementation((f) => Promise.resolve(f));

    const result = await service.update('1', { name: 'مدرسة جديدة' });

    expect(result.name).toBe('مدرسة جديدة');
  });

  it('should throw 404 when updating a missing facility', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(service.update('999', { name: 'x' })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should delete a facility', async () => {
    mockRepository.delete.mockResolvedValue({ affected: 1 });

    await service.remove('1');

    expect(mockRepository.delete).toHaveBeenCalledWith({ id: '1' });
  });

  it('should throw 404 when deleting a missing facility', async () => {
    mockRepository.delete.mockResolvedValue({ affected: 0 });

    await expect(service.remove('999')).rejects.toThrow(NotFoundException);
  });

  it('should write an audit log when a facility is created', async () => {
    const dto = { name: 'مدرسة', type: 'school' };
    mockVillagesService.findOne.mockResolvedValue({ id: '1' });
    mockRepository.create.mockReturnValue({ ...dto, villageId: '1' });
    mockRepository.save.mockResolvedValue({ id: '7', villageId: '1', ...dto });

    await service.create('1', dto, '5');

    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: '5',
        entityType: 'facilities',
        entityId: '7',
        action: 'CREATE',
      }),
      expect.anything(),
    );
  });
});