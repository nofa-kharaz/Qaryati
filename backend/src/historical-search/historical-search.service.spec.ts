
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException } from '@nestjs/common';

import { Village } from '../villages/village.entity';
import { HistoricalSearchService } from './historical-search.service';
import { HistoricalSearchDto } from './dto/historical-search.dto';

describe('HistoricalSearchService', () => {
  let service: HistoricalSearchService;

  const mockQB = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
  };

  const mockRepository = {
    createQueryBuilder: jest.fn(),
  };

  const makeDto = (
    values: Partial<HistoricalSearchDto> = {},
  ): HistoricalSearchDto =>
    Object.assign(new HistoricalSearchDto(), values);

  beforeEach(async () => {
    jest.clearAllMocks();

    mockRepository.createQueryBuilder.mockReturnValue(mockQB);
    mockQB.getManyAndCount.mockResolvedValue([
      [{ id: '1', nameAr: 'Test Village' }],
      1,
    ]);

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          HistoricalSearchService,
          {
            provide: getRepositoryToken(Village),
            useValue: mockRepository,
          },
        ],
      }).compile();

    service = module.get<HistoricalSearchService>(
      HistoricalSearchService,
    );
  });

  // TEST 1
  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  // TEST 2
  it('should return villages without filters', async () => {
    const result = await service.search(makeDto());

    expect(result.total).toBe(1);
    expect(result.page).toBe(0);
    expect(result.size).toBe(10);
    expect(result.totalPages).toBe(1);

    expect(mockRepository.createQueryBuilder)
      .toHaveBeenCalledWith('village');

    expect(mockQB.where).toHaveBeenCalledWith(
      'village.deleted_at IS NULL',
    );
  });

  // TEST 3
  it('should search current and historical village names', async () => {
    await service.search(
      makeDto({ name: 'الينابيع' }),
    );

    expect(mockQB.andWhere).toHaveBeenCalledWith(
      expect.stringContaining('FROM village_names vn'),
      { villageName: '%الينابيع%' },
    );
  });

  // TEST 4
  it('should search by historical event title', async () => {
    await service.search(
      makeDto({ eventTitle: 'المدرسة' }),
    );

    expect(mockQB.andWhere).toHaveBeenCalledWith(
      expect.stringContaining('he.title LIKE :eventTitle'),
      { eventTitle: '%المدرسة%' },
    );
  });

  // TEST 5
  it('should filter by historical period label', async () => {
    await service.search(
      makeDto({ periodLabel: 'Ottoman' }),
    );

    expect(mockQB.andWhere).toHaveBeenCalledWith(
      expect.stringContaining(
        'he.period_label LIKE :periodLabel',
      ),
      { periodLabel: '%Ottoman%' },
    );
  });

  // TEST 6
  it('should search overlapping year ranges', async () => {
    await service.search(
      makeDto({
        fromYear: 1932,
        toYear: 1940,
      }),
    );

    expect(mockQB.andWhere).toHaveBeenCalledWith(
      expect.stringContaining('FROM historical_events he'),
      {
        fromYear: 1932,
        toYear: 1940,
      },
    );
  });

  // TEST 7
  it('should reject an invalid year range', async () => {
    await expect(
      service.search(
        makeDto({
          fromYear: 2000,
          toYear: 1900,
        }),
      ),
    ).rejects.toThrow(BadRequestException);

    expect(mockRepository.createQueryBuilder)
      .not.toHaveBeenCalled();
  });

  // TEST 8
  it('should search by landmark name', async () => {
    await service.search(
      makeDto({ landmarkName: 'Spring' }),
    );

    expect(mockQB.andWhere).toHaveBeenCalledWith(
      expect.stringContaining('lm.name LIKE :landmarkName'),
      { landmarkName: '%Spring%' },
    );
  });

  // TEST 9
  it('should filter by landmark type', async () => {
    await service.search(
      makeDto({ landmarkType: 'spring' }),
    );

    expect(mockQB.andWhere).toHaveBeenCalledWith(
      expect.stringContaining('lm.type = :landmarkType'),
      { landmarkType: 'spring' },
    );
  });

  // TEST 10
  it('should combine multiple search filters', async () => {
    await service.search(
      makeDto({
        name: 'الينابيع',
        eventTitle: 'المدرسة',
        fromYear: 1930,
        toYear: 1940,
        landmarkType: 'spring',
      }),
    );

    expect(mockQB.andWhere).toHaveBeenCalledTimes(3);

    const conditions = mockQB.andWhere.mock.calls
      .map((call) => call[0] as string);

    expect(conditions.some((sql) =>
      sql.includes('village_names'),
    )).toBe(true);

    expect(conditions.some((sql) =>
      sql.includes('historical_events'),
    )).toBe(true);

    expect(conditions.some((sql) =>
      sql.includes('landmarks'),
    )).toBe(true);
  });

  // TEST 11
  it('should return empty results', async () => {
    mockQB.getManyAndCount.mockResolvedValueOnce([
      [],
      0,
    ]);

    const result = await service.search(
      makeDto({ name: 'Unknown Village' }),
    );

    expect(result.data).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.totalPages).toBe(0);
  });

  // TEST 12
  it('should support pagination', async () => {
    mockQB.getManyAndCount.mockResolvedValueOnce([
      [{ id: '1' }],
      25,
    ]);

    const result = await service.search(
      makeDto({
        page: 1,
        size: 5,
      }),
    );

    expect(mockQB.skip).toHaveBeenCalledWith(5);
    expect(mockQB.take).toHaveBeenCalledWith(5);

    expect(result.page).toBe(1);
    expect(result.size).toBe(5);
    expect(result.totalPages).toBe(5);
  });

  // TEST 13
  it('should limit page size to 100', async () => {
    const result = await service.search(
      makeDto({ size: 500 }),
    );

    expect(mockQB.take).toHaveBeenCalledWith(100);
    expect(result.size).toBe(100);
  });
});
