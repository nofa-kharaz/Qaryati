
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import {
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { HistoryService } from './history.service';
import { History } from './history.entity';
import { AuditService } from '../audit/audit.service';

describe('HistoryService', () => {
  let service: HistoryService;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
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
    mockRepository.findOneBy.mockResolvedValue(null);

    mockDataSource.transaction.mockImplementation(
      async (callback) => callback(mockManager),
    );

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          HistoryService,
          {
            provide: getRepositoryToken(History),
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

    service = module.get<HistoryService>(HistoryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // CREATE
  it('should create history and audit log', async () => {
    const record = {
      id: '1',
      villageId: '1',
      overview: 'Village history',
      referenceId: null,
    };

    mockRepository.create.mockReturnValue(record);
    mockRepository.save.mockResolvedValue(record);

    const result = await service.create(
      '1',
      'Village history',
    );

    expect(result).toEqual(record);
    expect(mockRepository.save).toHaveBeenCalledWith(record);

    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'CREATE',
        entityType: 'village_histories',
        entityId: '1',
      }),
      mockManager,
    );
  });

  it('should reject history for missing village', async () => {
    mockManager.query.mockResolvedValueOnce([]);

    await expect(
      service.create('999', 'Village history'),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.save).not.toHaveBeenCalled();
    expect(mockAuditService.logChange).not.toHaveBeenCalled();
  });

  it('should reject duplicate village history', async () => {
    mockRepository.findOneBy.mockResolvedValue({
      id: '1',
      villageId: '1',
      overview: 'Existing history',
    });

    await expect(
      service.create('1', 'New history'),
    ).rejects.toThrow(ConflictException);

    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it('should reject missing reference', async () => {
    mockManager.query
      .mockResolvedValueOnce([{ id: '1' }])
      .mockResolvedValueOnce([]);

    await expect(
      service.create('1', 'Village history', '999'),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  // READ
  it('should get history by village', async () => {
    const record = {
      id: '1',
      villageId: '1',
      overview: 'Village history',
      referenceId: null,
    };

    mockRepository.findOneBy.mockResolvedValue(record);

    const result = await service.findByVillage('1');

    expect(result).toEqual(record);
    expect(mockRepository.findOneBy).toHaveBeenCalledWith({
      villageId: '1',
    });
  });

  it('should reject missing history', async () => {
    await expect(
      service.findByVillage('999'),
    ).rejects.toThrow(NotFoundException);
  });

  // UPDATE
  it('should update history and audit log', async () => {
    const record = {
      id: '1',
      villageId: '1',
      overview: 'Old history',
      referenceId: null,
    };

    mockRepository.findOneBy.mockResolvedValue(record);
    mockRepository.save.mockImplementation(async (data) => data);

    const result = await service.update('1', {
      overview: 'Updated history',
    });

    expect(result.overview).toBe('Updated history');

    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'UPDATE',
        entityType: 'village_histories',
        changeDetails: expect.objectContaining({
          before: expect.objectContaining({
            overview: 'Old history',
          }),
          after: expect.objectContaining({
            overview: 'Updated history',
          }),
        }),
      }),
      mockManager,
    );
  });

  // DELETE
  it('should delete history and audit log', async () => {
    const record = {
      id: '1',
      villageId: '1',
      overview: 'Village history',
      referenceId: null,
    };

    mockRepository.findOneBy.mockResolvedValue(record);
    mockRepository.remove.mockResolvedValue(record);

    await service.remove('1');

    expect(mockRepository.remove).toHaveBeenCalledWith(record);

    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'DELETE',
        entityType: 'village_histories',
        entityId: '1',
      }),
      mockManager,
    );
  });

  it('should reject deleting missing history', async () => {
    await expect(
      service.remove('999'),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.remove).not.toHaveBeenCalled();
  });
});
