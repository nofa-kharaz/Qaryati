
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { HistoricalEventsService } from './historical-events.service';
import { HistoricalEvent } from './historical-event.entity';
import { AuditService } from '../audit/audit.service';

describe('HistoricalEventsService', () => {
  let service: HistoricalEventsService;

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
          HistoricalEventsService,
          {
            provide: getRepositoryToken(HistoricalEvent),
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

    service = module.get<HistoricalEventsService>(
      HistoricalEventsService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // CREATE
  it('should create an event and audit log', async () => {
    const dto = {
      title: 'Village event',
      description: 'Historical description',
      startYear: 1950,
      endYear: 1955,
    };

    const record = {
      id: '1',
      villageId: '1',
      ...dto,
      periodLabel: null,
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
        entityType: 'historical_events',
        entityId: '1',
      }),
      mockManager,
    );
  });

  it('should reject an event for a missing village', async () => {
    mockManager.query.mockResolvedValueOnce([]);

    await expect(
      service.create('999', {
        title: 'Event',
        description: 'Description',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it('should reject invalid year range', async () => {
    await expect(
      service.create('1', {
        title: 'Event',
        description: 'Description',
        startYear: 2000,
        endYear: 1900,
      }),
    ).rejects.toThrow(BadRequestException);

    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it('should reject a missing reference', async () => {
    mockManager.query
      .mockResolvedValueOnce([{ id: '1' }])
      .mockResolvedValueOnce([]);

    await expect(
      service.create('1', {
        title: 'Event',
        description: 'Description',
        referenceId: '999',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  // READ
  it('should get events ordered by year', async () => {
    const records = [
      { id: '1', startYear: 1950 },
      { id: '2', startYear: 2000 },
    ];

    mockRepository.find.mockResolvedValue(records);

    const result = await service.findByVillage('1');

    expect(result).toEqual(records);
    expect(mockRepository.find).toHaveBeenCalledWith({
      where: { villageId: '1' },
      order: {
        startYear: 'ASC',
        id: 'ASC',
      },
    });
  });

  // UPDATE
  it('should update an event and audit log', async () => {
    const record = {
      id: '1',
      villageId: '1',
      title: 'Old event',
      description: 'Old description',
      startYear: 1950,
      endYear: 1955,
      periodLabel: null,
      referenceId: null,
    };

    mockRepository.findOneBy.mockResolvedValue(record);
    mockRepository.save.mockImplementation(
      async (event) => event,
    );

    const result = await service.update('1', {
      title: 'Updated event',
      startYear: 1960,
      endYear: 1965,
    });

    expect(result.title).toBe('Updated event');
    expect(result.startYear).toBe(1960);

    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'UPDATE',
        entityType: 'historical_events',
        changeDetails: expect.objectContaining({
          before: expect.objectContaining({
            title: 'Old event',
          }),
          after: expect.objectContaining({
            title: 'Updated event',
          }),
        }),
      }),
      mockManager,
    );
  });

  it('should reject updating a missing event', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(
      service.update('999', {
        title: 'Updated event',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('should reject an invalid year range on update', async () => {
    mockRepository.findOneBy.mockResolvedValue({
      id: '1',
      startYear: 1950,
      endYear: 1955,
    });

    await expect(
      service.update('1', {
        endYear: 1900,
      }),
    ).rejects.toThrow(BadRequestException);

    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  // DELETE
  it('should delete an event and audit log', async () => {
    const record = {
      id: '1',
      villageId: '1',
      title: 'Village event',
    };

    mockRepository.findOneBy.mockResolvedValue(record);
    mockRepository.remove.mockResolvedValue(record);

    await service.remove('1');

    expect(mockRepository.remove).toHaveBeenCalledWith(record);

    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'DELETE',
        entityType: 'historical_events',
        entityId: '1',
      }),
      mockManager,
    );
  });

  it('should reject deleting a missing event', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(
      service.remove('999'),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.remove).not.toHaveBeenCalled();
  });
});
