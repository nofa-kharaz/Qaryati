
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
    createQueryBuilder: jest.fn(),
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

  // QueryBuilder وهمي قابل للتسلسل
  const makeQb = (rows: unknown[] = [], total = 0) => {
    const qb: any = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([rows, total]),
    };

    mockRepository.createQueryBuilder.mockReturnValue(qb);
    return qb;
  };

  it('should return a paginated page of audit logs, newest first', async () => {
    const logs = [{ id: '2' }, { id: '1' }];
    const qb = makeQb(logs, 25);

    const result = await service.findAll({
      page: 1,
      size: 10,
    } as any);

    expect(result).toEqual({
      data: logs,
      total: 25,
      page: 1,
      size: 10,
      totalPages: 3,
    });

    expect(qb.orderBy).toHaveBeenCalledWith(
      'audit.changed_at',
      'DESC',
    );

    expect(qb.addOrderBy).toHaveBeenCalledWith(
      'audit.id',
      'DESC',
    );

    expect(qb.skip).toHaveBeenCalledWith(10);
    expect(qb.take).toHaveBeenCalledWith(10);
    expect(qb.andWhere).not.toHaveBeenCalled();
  });

  it('should apply every filter when provided', async () => {
    const qb = makeQb([], 0);

    await service.findAll({
      entityType: 'villages',
      actorId: '3',
      action: 'UPDATE',
      from: '2026-12-01',
      to: '2026-12-02',
      page: 0,
      size: 10,
    });

    expect(qb.andWhere).toHaveBeenCalledWith(
      'audit.entity_type = :entityType',
      { entityType: 'villages' },
    );

    expect(qb.andWhere).toHaveBeenCalledWith(
      'audit.actor_id = :actorId',
      { actorId: '3' },
    );

    expect(qb.andWhere).toHaveBeenCalledWith(
      'audit.action = :action',
      { action: 'UPDATE' },
    );

    expect(qb.andWhere).toHaveBeenCalledWith(
      'audit.changed_at >= :from',
      { from: new Date('2026-12-01') },
    );

    expect(qb.andWhere).toHaveBeenCalledWith(
      'audit.changed_at <= :to',
      { to: new Date('2026-12-02T23:59:59.999Z') },
    );
  });

  it('should clamp page and size to safe values', async () => {
    const qb = makeQb([], 0);

    const result = await service.findAll({
      page: -4,
      size: 5000,
    } as any);

    expect(result.page).toBe(0);
    expect(result.size).toBe(100);
    expect(qb.take).toHaveBeenCalledWith(100);
  });

  it('should return paginated logs for a specific entity', async () => {
    const logs = [
      {
        id: '1',
        entityType: 'references',
        entityId: '5',
      },
    ];

    const qb = makeQb(logs, 1);

    const result = await service.findByEntity(
      'references',
      '5',
      {
        page: 0,
        size: 10,
      },
    );

    expect(result).toEqual({
      data: logs,
      total: 1,
      page: 0,
      size: 10,
      totalPages: 1,
    });

    expect(qb.where).toHaveBeenCalledWith(
      'audit.entity_type = :entityType',
      { entityType: 'references' },
    );

    expect(qb.andWhere).toHaveBeenCalledWith(
      'audit.entity_id = :entityId',
      { entityId: '5' },
    );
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

    await expect(
      service.findOne('999'),
    ).rejects.toThrow(NotFoundException);
  });
});
