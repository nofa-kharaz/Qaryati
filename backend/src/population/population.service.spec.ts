import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { PopulationService } from './population.service';
import { Population } from './population.entity';
import { AuditService } from '../audit/audit.service';
import { NotFoundException } from '@nestjs/common';

describe('PopulationService', () => {
  let service: PopulationService;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    remove: jest.fn(),
    query: jest.fn(),
  };

  const mockAuditService = {
    logChange: jest.fn(),
  };
  const mockManager = {
    getRepository: jest.fn(() => mockRepository),
    query: jest.fn(),
  };
  const mockDataSource = {
    transaction: jest.fn(async (callback) => callback(mockManager)),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockManager.query.mockResolvedValue([{ id: '1' }]);
    mockRepository.find.mockResolvedValue([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PopulationService,
        { provide: getRepositoryToken(Population), useValue: mockRepository },
        { provide: AuditService, useValue: mockAuditService },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<PopulationService>(PopulationService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a population record and audit log', async () => {
    const record = {
      id: '1',
      villageId: '1',
      year: 2020,
      population: 5000,
      referenceId: '1',
    };

    mockRepository.create.mockReturnValue(record);
    mockRepository.save.mockResolvedValue(record);
    mockAuditService.logChange.mockResolvedValue({ id: '1' });

    const result = await service.create('1', 2020, 5000, '1');

    expect(result).toEqual(record);
    expect(mockRepository.save).toHaveBeenCalledWith(record);
    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'CREATE',
        entityType: 'population_records',
        entityId: '1',
      }),
      expect.anything(),
    );
  });

  it('should get population records ordered by year', async () => {
    const records = [
      { year: 2010, population: 3000 },
      { year: 2020, population: 5000 },
    ];

    mockRepository.find.mockResolvedValue(records);

    const result = await service.findByVillage('1');

    expect(result).toEqual(records);
    expect(mockRepository.find).toHaveBeenCalledWith({
      where: { villageId: '1' },
      order: { year: 'ASC' },
    });
  });

  it('should throw NotFoundException when updating missing record', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(
      service.update('999', { population: 6000 }),
    ).rejects.toThrow(NotFoundException);
  });

  it('should delete a record and create an audit log', async () => {
    const record = {
      id: '1',
      villageId: '1',
      year: 2020,
      population: 5000,
      referenceId: '1',
    };

    mockRepository.findOneBy.mockResolvedValue(record);
    mockRepository.remove.mockResolvedValue(record);
    mockAuditService.logChange.mockResolvedValue({ id: '2' });

    await service.remove('1');

    expect(mockRepository.remove).toHaveBeenCalledWith(record);
    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'DELETE',
        entityType: 'population_records',
        entityId: '1',
      }),
      expect.anything(),
    );
  });

  it('should execute raw SQL for population trends', async () => {
    const trends = [
      { year: 2010, population: 3000, population_change: null },
      { year: 2020, population: 5000, population_change: 2000 },
    ];

    mockRepository.query.mockResolvedValue(trends);

    const result = await service.getTrends('1');

    expect(result).toEqual(trends);
    expect(mockRepository.query).toHaveBeenCalledWith(
      expect.stringContaining('LAG(population)'),
      ['1'],
    );
  });

  it('should reject creating population for missing village', async () => {
    mockManager.query.mockResolvedValueOnce([]);

    await expect(service.create('99999', 2022, 6500, '1')).rejects.toThrow(
      'Village not found',
    );

    expect(mockRepository.save).not.toHaveBeenCalled();
    expect(mockAuditService.logChange).not.toHaveBeenCalled();
  });

  it('should reject creating population with missing reference', async () => {
    mockManager.query
      .mockResolvedValueOnce([{ id: '1' }])
      .mockResolvedValueOnce([]);

    await expect(service.create('1', 2022, 6500, '99999')).rejects.toThrow(
      'Reference not found',
    );

    expect(mockRepository.save).not.toHaveBeenCalled();
    expect(mockAuditService.logChange).not.toHaveBeenCalled();
  });

  it('should reject updating population with missing reference', async () => {
    const record = {
      id: '1',
      villageId: '1',
      year: 2020,
      population: 5500,
      referenceId: '1',
    };

    mockRepository.findOneBy.mockResolvedValue(record);
    mockManager.query.mockResolvedValueOnce([]);

    await expect(
      service.update('1', { referenceId: '99999' }),
    ).rejects.toThrow('Reference not found');

    expect(mockRepository.save).not.toHaveBeenCalled();
    expect(mockAuditService.logChange).not.toHaveBeenCalled();
  });

  it('should mark different values for the same year as DISPUTED', async () => {
    const first = { id: '1', year: 2020, population: 5000, status: 'PENDING' };
    const second = { id: '2', year: 2020, population: 7000, status: 'PENDING' };
    mockRepository.create.mockReturnValue(second);
    mockRepository.save.mockResolvedValue(second);
    mockRepository.find.mockResolvedValue([first, second]);

    const result = await service.create('1', 2020, 7000, '2');

    expect(first.status).toBe('DISPUTED');
    expect(result.status).toBe('DISPUTED');
  });

  it('should verify one record and dispute the conflicting one', async () => {
    const first = { id: '1', year: 2020, population: 5000, status: 'DISPUTED' };
    const second = { id: '2', year: 2020, population: 7000, status: 'DISPUTED' };
    mockRepository.findOneBy.mockResolvedValue(first);
    mockRepository.find.mockResolvedValue([first, second]);

    const result = await service.verify('1', 'VERIFIED', '9');

    expect(result.status).toBe('VERIFIED');
    expect(second.status).toBe('DISPUTED');
  });
});