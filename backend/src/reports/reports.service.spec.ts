import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { ReportsService } from './reports.service';

describe('ReportsService', () => {
  let service: ReportsService;
  const mockDataSource = { query: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportsService,
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<ReportsService>(ReportsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return crops with numeric counts', async () => {
    mockDataSource.query.mockResolvedValue([
      { id: '1', nameAr: 'زيتون', nameEn: 'Olive', villagesCount: '3' },
    ]);

    const result = await service.topCrops(5);

    expect(result).toEqual([
      { id: '1', nameAr: 'زيتون', nameEn: 'Olive', villagesCount: 3 },
    ]);
    expect(mockDataSource.query).toHaveBeenCalledWith(
      expect.stringContaining('GROUP BY'),
      [5],
    );
  });

  it('should cap the limit at 100', async () => {
    mockDataSource.query.mockResolvedValue([]);

    await service.topCrops(500);

    expect(mockDataSource.query).toHaveBeenCalledWith(expect.any(String), [100]);
  });

  it('should raise the limit to at least 1', async () => {
    mockDataSource.query.mockResolvedValue([]);

    await service.topCrops(0);

    expect(mockDataSource.query).toHaveBeenCalledWith(expect.any(String), [1]);
  });
});