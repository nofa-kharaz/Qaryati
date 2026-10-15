
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ReferencesService } from './references.service';
import { Reference } from './references.entity';
import { AuditService } from '../audit/audit.service';

describe('ReferencesService', () => {
  let service: ReferencesService;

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
    getRepository: jest.fn(() => mockRepository),
  };

  const mockDataSource = {
    transaction: jest.fn(async (callback) => callback(mockManager)),
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    mockManager.getRepository.mockReturnValue(mockRepository);
    mockDataSource.transaction.mockImplementation(
      async (callback) => callback(mockManager),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReferencesService,
        {
          provide: getRepositoryToken(Reference),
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

    service = module.get<ReferencesService>(ReferencesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a reference and audit log', async () => {
    const reference = {
      id: '1',
      title: 'Palestinian Villages',
      author: null,
      sourceType: 'book',
      url: null,
      publicationYear: 2020,
    };

    mockRepository.create.mockReturnValue(reference);
    mockRepository.save.mockResolvedValue(reference);
    mockAuditService.logChange.mockResolvedValue({ id: '1' });

    const result = await service.create({
      title: 'Palestinian Villages',
      sourceType: 'book',
      publicationYear: 2020,
    });

    expect(result).toEqual(reference);
    expect(mockRepository.save).toHaveBeenCalledWith(reference);
    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: 'references',
        entityId: '1',
        action: 'CREATE',
      }),
      mockManager,
    );
  });

  it('should reject a reference with an empty title', async () => {
    await expect(
      service.create({
        title: '',
        sourceType: 'book',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  it('should return all references', async () => {
    const references = [
      { id: '1', title: 'Source One' },
      { id: '2', title: 'Source Two' },
    ];

    mockRepository.find.mockResolvedValue(references);

    const result = await service.findAll();

    expect(result).toEqual(references);
    expect(mockRepository.find).toHaveBeenCalled();
  });

  it('should return one reference', async () => {
    const reference = {
      id: '1',
      title: 'Palestinian Villages',
    };

    mockRepository.findOneBy.mockResolvedValue(reference);

    const result = await service.findOne('1');

    expect(result).toEqual(reference);
    expect(mockRepository.findOneBy).toHaveBeenCalledWith({
      id: '1',
    });
  });

  it('should throw NotFoundException for a missing reference', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(service.findOne('999')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should update a reference and audit log', async () => {
    const reference = {
      id: '1',
      title: 'Old Title',
      author: null,
      sourceType: 'book',
      url: null,
      publicationYear: 2020,
    };

    mockRepository.findOneBy.mockResolvedValue(reference);
    mockRepository.save.mockImplementation(async (record) => record);
    mockAuditService.logChange.mockResolvedValue({ id: '2' });

    const result = await service.update('1', {
      title: 'New Title',
    });

    expect(result.title).toBe('New Title');
    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: 'references',
        entityId: '1',
        action: 'UPDATE',
      }),
      mockManager,
    );
  });

  it('should delete a reference and audit log', async () => {
    const reference = {
      id: '1',
      title: 'Test Reference',
      sourceType: 'book',
    };

    mockRepository.findOneBy.mockResolvedValue(reference);
    mockRepository.remove.mockResolvedValue(reference);
    mockAuditService.logChange.mockResolvedValue({ id: '3' });

    await service.remove('1');

    expect(mockRepository.remove).toHaveBeenCalledWith(reference);
    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: 'references',
        entityId: '1',
        action: 'DELETE',
      }),
      mockManager,
    );
  });

  it('should reject updating a missing reference', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(
      service.update('999', { title: 'New Title' }),
    ).rejects.toThrow(NotFoundException);
  });
});
