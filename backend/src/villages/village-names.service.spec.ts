import { NotFoundException, BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { Village } from './village.entity';
import { VillageName } from './village-name.entity';
import { VillageNamesService } from './village-names.service';
import { AuditService } from '../audit/audit.service';

describe('VillageNamesService', () => {
  let service: VillageNamesService;

  const namesRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    delete: jest.fn(),
  };

  const villagesRepository = {
    findOneBy: jest.fn(),
  };

  const mockManager = {
    getRepository: jest.fn(),
  };

  const mockDataSource = {
    transaction: jest.fn(),
  };

  const mockAuditService = {
    logChange: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    mockManager.getRepository.mockReturnValue(namesRepository);
    mockDataSource.transaction.mockImplementation(
      async (callback: (manager: unknown) => unknown) =>
        callback(mockManager),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VillageNamesService,
        {
          provide: getRepositoryToken(VillageName),
          useValue: namesRepository,
        },
        {
          provide: getRepositoryToken(Village),
          useValue: villagesRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: AuditService,
          useValue: mockAuditService,
        },
      ],
    }).compile();

    service = module.get<VillageNamesService>(VillageNamesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should add an alternative name', async () => {
    villagesRepository.findOneBy.mockResolvedValue({
      id: '1',
      nameAr: 'سبسطية',
    });

    const dto = {
      name: 'Sebastiya',
      nameType: 'TRANSLITERATION',
    };

    const name = {
      id: '1',
      villageId: '1',
      ...dto,
    };

    namesRepository.create.mockReturnValue(name);
    namesRepository.save.mockResolvedValue(name);

    const result = await service.create('1', dto);

    expect(result).toEqual(name);
    expect(namesRepository.save).toHaveBeenCalled();
    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: 'village_names',
        action: 'CREATE',
      }),
      mockManager,
    );
  });

  it('should return village names', async () => {
    villagesRepository.findOneBy.mockResolvedValue({
      id: '1',
    });

    const names = [
      {
        id: '1',
        villageId: '1',
        name: 'Sebastiya',
      },
    ];

    namesRepository.find.mockResolvedValue(names);

    expect(await service.findAll('1')).toEqual(names);
  });

  it('should reject a missing village', async () => {
    villagesRepository.findOneBy.mockResolvedValue(null);

    await expect(
      service.create('999', {
        name: 'Test',
        nameType: 'ALTERNATIVE',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('should reject an invalid year range', async () => {
    villagesRepository.findOneBy.mockResolvedValue({
      id: '1',
    });

    await expect(
      service.create('1', {
        name: 'Old Name',
        nameType: 'HISTORICAL',
        validFromYear: 2000,
        validToYear: 1900,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should update a village name', async () => {
    const name = {
      id: '1',
      villageId: '1',
      name: 'Sebastiya',
      nameType: 'TRANSLITERATION',
      validFromYear: null,
      validToYear: null,
    };

    namesRepository.findOneBy.mockResolvedValue(name);
    namesRepository.save.mockImplementation(async (value) => value);

    const result = await service.update('1', {
      name: 'Sebastia',
    });

    expect(result.name).toBe('Sebastia');
    expect(namesRepository.save).toHaveBeenCalled();
    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: 'village_names',
        action: 'UPDATE',
      }),
      mockManager,
    );
  });

  it('should delete a village name', async () => {
    namesRepository.findOneBy.mockResolvedValue({
      id: '1',
    });

    namesRepository.delete.mockResolvedValue({
      affected: 1,
    });

    await service.remove('1');

    expect(namesRepository.delete).toHaveBeenCalledWith('1');
    expect(mockAuditService.logChange).toHaveBeenCalledWith(
      expect.objectContaining({
        entityType: 'village_names',
        action: 'DELETE',
      }),
      mockManager,
    );
  });
});