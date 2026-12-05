import {
  ConflictException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { VillagesService } from '../villages/villages.service';
import { GeocodingService } from './geocoding.service';
import { GeocodingProviderError } from './providers/geocoding-provider';

describe('GeocodingService', () => {
  const place = {
    placeId: 1,
    displayName: 'Sebastia, Nablus',
    latitude: 32.276,
    longitude: 35.197,
  };
  const provider = { name: 'Fake', search: jest.fn() };
  const villages = { findOne: jest.fn() };
  const audit = { logChange: jest.fn() };
  const repository = { findOne: jest.fn(), save: jest.fn() };
  const dataSource = {
    transaction: jest.fn((work: (manager: unknown) => unknown) =>
      work({ getRepository: () => repository }),
    ),
  };
  let service: GeocodingService;

  const village = (latitude: string | null) => ({
    id: '1',
    nameAr: 'سبسطية',
    nameEn: 'Sebastia',
    latitude,
    longitude: latitude,
  });

  beforeEach(() => {
    jest.clearAllMocks();
    provider.search.mockResolvedValue([place]);
    villages.findOne.mockResolvedValue(village(null));
    repository.findOne.mockResolvedValue(village(null));
    repository.save.mockImplementation((value: unknown) =>
      Promise.resolve(value),
    );
    service = new GeocodingService(
      provider,
      villages as unknown as VillagesService,
      audit as unknown as AuditService,
      dataSource as unknown as DataSource,
    );
  });

  it('should cache repeated searches', async () => {
    await service.search('Sebastia');
    const result = await service.search('sebastia');

    expect(result.source).toBe('cache');
    expect(provider.search).toHaveBeenCalledTimes(1);
  });

  it('should turn provider failures into 503', async () => {
    provider.search.mockRejectedValue(
      new GeocodingProviderError('unavailable', 'down'),
    );

    await expect(service.search('Sebastia')).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('should save the chosen location and audit its source', async () => {
    const saved = await service.applyToVillage('1', { placeId: 1 });

    expect(saved.latitude).toBe('32.2760000');
    expect(audit.logChange).toHaveBeenCalledTimes(1);
  });

  it('should not overwrite coordinates silently', async () => {
    repository.findOne.mockResolvedValue(village('32.1000000'));

    await expect(service.applyToVillage('1', { placeId: 1 })).rejects.toThrow(
      ConflictException,
    );
    expect(repository.save).not.toHaveBeenCalled();
  });

  it('should reject an unknown place', async () => {
    await expect(service.applyToVillage('1', { placeId: 99 })).rejects.toThrow(
      NotFoundException,
    );
  });
});