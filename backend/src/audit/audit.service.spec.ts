
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { AuditService } from './audit.service';
import { AuditLog } from './audit.entity';

describe('AuditService', () => {
  let service: AuditService;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          AuditService,
          {
            provide: getRepositoryToken(AuditLog),
            useValue: mockRepository,
          },
        ],
      }).compile();

    service = module.get<AuditService>(AuditService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create an audit log', async () => {
    const data = {
      actorId: null,
      entityType: 'references',
      entityId: '1',
      action: 'CREATE' as const,
      changeDetails: { title: 'Test Reference' },
    };

    const auditLog = {
      id: '1',
      ...data,
    };

    mockRepository.create.mockReturnValue(auditLog);
    mockRepository.save.mockResolvedValue(auditLog);

    const result = await service.logChange(data);

    expect(result).toEqual(auditLog);
    expect(mockRepository.create).toHaveBeenCalledWith(data);
    expect(mockRepository.save).toHaveBeenCalledWith(auditLog);
  });

  it('should create an audit log using a transaction manager', async () => {
    const data = {
      actorId: null,
      entityType: 'population_records',
      entityId: '2',
      action: 'UPDATE' as const,
    };

    const auditLog = {
      id: '2',
      ...data,
      changeDetails: null,
    };

    const transactionRepository = {
      create: jest.fn().mockReturnValue(auditLog),
      save: jest.fn().mockResolvedValue(auditLog),
    };

    const manager = {
      getRepository: jest.fn().mockReturnValue(transactionRepository),
    };

    const result = await service.logChange(
      data,
      manager as any,
    );

    expect(result).toEqual(auditLog);
    expect(manager.getRepository).toHaveBeenCalledWith(AuditLog);
    expect(transactionRepository.save).toHaveBeenCalledWith(auditLog);
    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it('should return all audit logs ordered by date', async () => {
    const logs = [
      { id: '2', action: 'UPDATE' },
      { id: '1', action: 'CREATE' },
    ];

    mockRepository.find.mockResolvedValue(logs);

    const result = await service.findAll();

    expect(result).toEqual(logs);
    expect(mockRepository.find).toHaveBeenCalledWith({
      order: {
        changedAt: 'DESC',
        id: 'DESC',
      },
    });
  });

  it('should return audit logs for a specific entity', async () => {
    const logs = [
      {
        id: '1',
        entityType: 'references',
        entityId: '5',
        action: 'CREATE',
      },
    ];

    mockRepository.find.mockResolvedValue(logs);

    const result = await service.findByEntity(
      'references',
      '5',
    );

    expect(result).toEqual(logs);
    expect(mockRepository.find).toHaveBeenCalledWith({
      where: {
        entityType: 'references',
        entityId: '5',
      },
      order: {
        changedAt: 'DESC',
        id: 'DESC',
      },
    });
  });

  it('should return one audit log by ID', async () => {
    const log = {
      id: '1',
      action: 'CREATE',
    };

    mockRepository.findOneBy.mockResolvedValue(log);

    const result = await service.findOne('1');

    expect(result).toEqual(log);
    expect(mockRepository.findOneBy).toHaveBeenCalledWith({
      id: '1',
    });
  });

  it('should throw NotFoundException for a missing audit log', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne('999')).rejects.toThrow(
      NotFoundException,
    );
  });
});
