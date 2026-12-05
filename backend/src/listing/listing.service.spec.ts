import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';

import { Reference } from '../references/references.entity';
import { Crop } from '../crops/crop.entity';
import { Landmark } from '../landmarks/landmark.entity';
import { Heritage } from '../heritage/heritage.entity';
import { HistoricalEvent } from '../historical-events/historical-event.entity';
import { VillagesService } from '../villages/villages.service';
import { ListingService } from './listing.service';
import { ListCropsDto, ListEventsDto } from './list-query.dto';

describe('ListingService', () => {
  let service: ListingService;

  const mockRepository = { findAndCount: jest.fn() };
  const mockVillagesService = { findOne: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockRepository.findAndCount.mockResolvedValue([[{ id: '1' }], 11]);
    mockVillagesService.findOne.mockResolvedValue({ id: '1' });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListingService,
        { provide: getRepositoryToken(Reference), useValue: mockRepository },
        { provide: getRepositoryToken(Crop), useValue: mockRepository },
        { provide: getRepositoryToken(Landmark), useValue: mockRepository },
        { provide: getRepositoryToken(Heritage), useValue: mockRepository },
        {
          provide: getRepositoryToken(HistoricalEvent),
          useValue: mockRepository,
        },
        { provide: VillagesService, useValue: mockVillagesService },
      ],
    }).compile();

    service = module.get<ListingService>(ListingService);
  });

  it('should paginate and return the totals', async () => {
    const query = Object.assign(new ListCropsDto(), { page: 1, size: 5 });

    const result = await service.listCrops(query);

    expect(result).toEqual({
      data: [{ id: '1' }],
      total: 11,
      page: 1,
      size: 5,
      totalPages: 3,
    });
    expect(mockRepository.findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 5, take: 5 }),
    );
  });

  it('should reject a wrong year range', async () => {
    const query = Object.assign(new ListEventsDto(), {
      fromYear: 2000,
      toYear: 1900,
    });

    await expect(service.listEvents('1', query)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should return 404 for a missing village', async () => {
    mockVillagesService.findOne.mockRejectedValue(
      new NotFoundException('Village not found'),
    );

    await expect(
      service.listEvents('999', new ListEventsDto()),
    ).rejects.toThrow(NotFoundException);
  });
});