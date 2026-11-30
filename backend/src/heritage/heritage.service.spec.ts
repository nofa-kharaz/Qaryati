
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { NotFoundException } from '@nestjs/common';

import { HeritageService } from './heritage.service';
import { Heritage } from './heritage.entity';
import { AuditService } from '../audit/audit.service';

describe('HeritageService', () => {
  let service: HeritageService;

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
          HeritageService,
          {
            provide: getRepositoryToken(Heritage),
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

    service = module.get<HeritageService>(HeritageService);
  });

  // TEST 1
  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // TEST 2: CREATE
  it('should create a heritage item and audit log', async () => {
    const dto = {
      name: 'Palestinian Embroidery',
      category: 'craft',
      description: 'Traditional Palestinian craft',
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
        entityType: 'heritage_items',
        entityId: '1',
        action: 'CREATE',
        changeDetails: expect.objectContaining({
          before: null,
          after: expect.objectContaining({
            name: 'Palestinian Embroidery',
          }),
        }),
      }),
      mockManager,
    );
  });

  // TEST 3: MISSING VILLAGE
  it('should reject a missing village', async () => {
    mockManager.query.mockResolvedValueOnce([]);

    await expect(
      service.create('999', {
        name: 'Traditional Food',
        category: 'food',
        description: 'Palestinian food',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.save).not.toHaveBeenCalled();
    expect(mockAuditService.logChange).not.toHaveBeenCalled();
  });

  // TEST 4: MISSING REFERENCE
  it('should reject a missing reference', async () => {
    mockManager.query
      .mockResolvedValueOnce([{ id: '1' }])
      .mockResolvedValueOnce([]);

    await expect(
      service.create('1', {
        name: 'Traditional Food',
        category: 'food',
        description: 'Palestinian food',
        referenceId: '999',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  // TEST 5: OPTIONAL REFERENCE
  it('should create heritage without a reference', async () => {
    const dto = {
      name: 'Dabke',
      category: 'folklore',
      description: 'Traditional Palestinian dance',
    };

    const record = {
      id: '2',
      villageId: '1',
      ...dto,
      referenceId: null,
    };

    mockRepository.create.mockReturnValue(record);
    mockRepository.save.mockResolvedValue(record);

    const result = await service.create('1', dto);

    expect(result.referenceId).toBeNull();

    expect(mockRepository.create).toHaveBeenCalledWith({
      villageId: '1',
      name: 'Dabke',
      category: 'folklore',
      description: 'Traditional Palestinian dance',
      referenceId: null,
    });
  });

  // TEST 6: READ
  it('should get heritage items ordered by name', async () => {
    const records = [
      { id: '1', name: 'Dabke' },
      { id: '2', name: 'Embroidery' },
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

  // TEST 7: UPDATE
  it('should update heritage and audit log', async () => {
    const record = {
      id: '1',
      villageId: '1',
      name: 'Old Craft',
      category: 'craft',
      description: 'Old description',
      referenceId: null,
    };

    mockRepository.findOneBy.mockResolvedValue(record);
    mockRepository.save.mockImplementation(
      async (heritage) => heritage,
    );

    const result = await service.update('1', {
      name: 'Traditional Craft',
      description: 'Updated description',
    });

    expect(result.name).toBe('Traditional Craft');
    expect(result.description).toBe('Updated description');

    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: 'heritage_items',
        entityId: '1',
        action: 'UPDATE',
        changeDetails: expect.objectContaining({
          before: expect.objectContaining({
            name: 'Old Craft',
          }),
          after: expect.objectContaining({
            name: 'Traditional Craft',
          }),
        }),
      }),
      mockManager,
    );
  });

  // TEST 8: UPDATE MISSING ITEM
  it('should reject updating a missing heritage item', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(
      service.update('999', {
        name: 'Updated Heritage',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  // TEST 9: UPDATE MISSING REFERENCE
  it('should reject updating with a missing reference', async () => {
    const record = {
      id: '1',
      villageId: '1',
      name: 'Dabke',
      category: 'folklore',
      description: 'Traditional dance',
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

  // TEST 10: DELETE
  it('should delete heritage and audit log', async () => {
    const record = {
      id: '1',
      villageId: '1',
      name: 'Dabke',
      category: 'folklore',
      description: 'Traditional dance',
      referenceId: null,
    };

    mockRepository.findOneBy.mockResolvedValue(record);
    mockRepository.remove.mockResolvedValue(record);

    await service.remove('1');

    expect(mockRepository.remove).toHaveBeenCalledWith(record);

    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: 'heritage_items',
        entityId: '1',
        action: 'DELETE',
        changeDetails: expect.objectContaining({
          before: expect.objectContaining({
            name: 'Dabke',
          }),
          after: null,
        }),
      }),
      mockManager,
    );
  });

  // TEST 11: DELETE MISSING ITEM
  it('should reject deleting a missing heritage item', async () => {
    mockRepository.findOneBy.mockResolvedValue(null);

    await expect(
      service.remove('999'),
    ).rejects.toThrow(NotFoundException);

    expect(mockRepository.remove).not.toHaveBeenCalled();
    expect(mockAuditService.logChange).not.toHaveBeenCalled();
  });
});
