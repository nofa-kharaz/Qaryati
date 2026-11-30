
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { NotFoundException } from '@nestjs/common';

import { LandmarksService } from './landmarks.service';
import { Landmark } from './landmark.entity';
import { AuditService } from '../audit/audit.service';

describe('LandmarksService', () => {
  let service: LandmarksService;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    remove: jest.fn(),
  };

  const mockAuditService = {
    logChange: jest.fn(),
  };

  const mockManager = {
    getRepository: jest.fn(),
    query: jest.fn(),
  };

  const mockDataSource = {
    transaction: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    mockManager.getRepository.mockReturnValue(mockRepository);
    mockManager.query.mockResolvedValue([{ id: '1' }]);

    mockDataSource.transaction.mockImplementation(
      async (callback) => callback(mockManager),
    );

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          LandmarksService,
          {
            provide: getRepositoryToken(Landmark),
            useValue: mockRepository,
          },
          {
            provide: AuditService,
            useValue: mockAuditService,
          },
          {
            provide: DataSource,
            useValue: mockDataSource,
          },
        ],
      }).compile();

    service = module.get<LandmarksService>(LandmarksService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // CREATE
  it('should create a landmark and audit log', async () => {
    const dto = {
      name: 'Old Spring',
      type: 'spring',
      description: 'Historical spring',
      locationDescription: 'Village center',
    };

    const record = {
      id: '1',
      villageId: '1',
      ...dto,
      referenceId: null,
    };

    mockRepository.create.mockReturnValue(record);
    mockRepository.save.mockResolvedValue(record);

    const result = await service.create('1', dto);

    expect(result).toEqual(record);
    expect(mockRepository.save).toHaveBeenCalledWith(record);

    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'CREATE',
        entityType: 'landmarks',
        entityId: '1',
      }),
      mockManager,
    );
  });

  it('should reject a missing village', async () => {
    mockManager.query.mockResolvedValueOnce([]);

    await expect(
      service.create('999', {
        name: 'Old Spring',
        type: 'spring',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.save).not.toHaveBeenCalled();
    expect(mockAuditService.logChange).not.toHaveBeenCalled();
  });

  it('should reject a missing reference', async () => {
    mockManager.query
      .mockResolvedValueOnce([{ id: '1' }])
      .mockResolvedValueOnce([]);

    await expect(
      service.create('1', {
        name: 'Old Spring',
        type: 'spring',
        referenceId: '999',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it('should create a landmark without optional fields', async () => {
    const dto = {
      name: 'Ancient Building',
      type: 'archaeological',
    };

    const record = {
      id: '2',
      villageId: '1',
      name: dto.name,
      type: dto.type,
      description: null,
      locationDescription: null,
      referenceId: null,
    };

    mockRepository.create.mockReturnValue(record);
    mockRepository.save.mockResolvedValue(record);

    const result = await service.create('1', dto);

    expect(result).toEqual(record);
    expect(mockRepository.create).toHaveBeenCalledWith({
      villageId: '1',
      name: 'Ancient Building',
      type: 'archaeological',
      description: null,
      locationDescription: null,
      referenceId: null,
    });
  });

  // READ
  it('should get landmarks ordered by name', async () => {
    const records = [
      { id: '1', name: 'Ancient Building' },
      { id: '2', name: 'Old Spring' },
    ];

    mockRepository.find.mockResolvedValue(records);

    const result = await service.findByVillage('1');

    expect(result).toEqual(records);
    expect(mockRepository.find).toHaveBeenCalledWith({
      where: { villageId: '1' },
      order: {
        name: 'ASC',
        id: 'ASC',
      },
    });
  });

  // UPDATE
  it('should update a landmark and audit log', async () => {
    const record = {
      id: '1',
      villageId: '1',
      name: 'Old Spring',
      type: 'spring',
      description: 'Old description',
      locationDescription: 'Village center',
      referenceId: null,
    };

    mockRepository.findOneBy.mockResolvedValue(record);
    mockRepository.save.mockImplementation(
      async (landmark) => landmark,
    );

    const result = await service.update('1', {
      name: 'Historical Spring',
      type: 'historical',
    });

    expect(result.name).toBe('Historical Spring');
    expect(result.type).toBe('historical');

    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'UPDATE',
        entityType: 'landmarks',
        entityId: '1',
        changeDetails: expect.objectContaining({
          before: expect.objectContaining({
            name: 'Old Spring',
          }),
          after: expect.objectContaining({
            name: 'Historical Spring',
          }),
        }),
      }),
      mockManager,
    );
  });

  it('should reject updating a missing landmark', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(
      service.update('999', {
        name: 'Updated Landmark',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it('should reject updating with a missing reference', async () => {
    const record = {
      id: '1',
      villageId: '1',
      name: 'Old Spring',
      type: 'spring',
      referenceId: null,
    };

    mockRepository.findOneBy.mockResolvedValue(record);
    mockManager.query.mockResolvedValueOnce([]);

    await expect(
      service.update('1', {
        referenceId: '999',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.save).not.toHaveBeenCalled();
    expect(mockAuditService.logChange).not.toHaveBeenCalled();
  });

  // DELETE
  it('should delete a landmark and audit log', async () => {
    const record = {
      id: '1',
      villageId: '1',
      name: 'Old Spring',
      type: 'spring',
    };

    mockRepository.findOneBy.mockResolvedValue(record);
    mockRepository.remove.mockResolvedValue(record);

    await service.remove('1');

    expect(mockRepository.remove).toHaveBeenCalledWith(record);

    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'DELETE',
        entityType: 'landmarks',
        entityId: '1',
        changeDetails: expect.objectContaining({
          before: expect.objectContaining({
            name: 'Old Spring',
          }),
          after: null,
        }),
      }),
      mockManager,
    );
  });

  it('should reject deleting a missing landmark', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(
      service.remove('999'),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.remove).not.toHaveBeenCalled();
    expect(mockAuditService.logChange).not.toHaveBeenCalled();
  });
});
