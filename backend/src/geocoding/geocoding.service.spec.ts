
import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { GeocodingService } from './geocoding.service';

describe('GeocodingService', () => {
  let service: GeocodingService;
  const originalUserAgent = process.env.NOMINATIM_USER_AGENT;
  const originalFetch = global.fetch;

  beforeEach(() => {
    service = new GeocodingService();
    process.env.NOMINATIM_USER_AGENT =
      'QaryatiTest/1.0 (test@example.com)';
    jest.restoreAllMocks();
  });

  afterAll(() => {
    if (originalUserAgent === undefined) {
      delete process.env.NOMINATIM_USER_AGENT;
    } else {
      process.env.NOMINATIM_USER_AGENT = originalUserAgent;
    }

    global.fetch = originalFetch;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should reject a short search query', async () => {
    await expect(service.search('a')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should reject an empty query', async () => {
    await expect(service.search('')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should reject missing provider configuration', async () => {
    delete process.env.NOMINATIM_USER_AGENT;

    await expect(
      service.search('Sebastia, Nablus'),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('should return results from the external API', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        {
          place_id: 1,
          display_name: 'Sebastia, Nablus',
          lat: '32.276',
          lon: '35.197',
        },
      ],
    });

    global.fetch = mockFetch as unknown as typeof fetch;

    const result = await service.search(
      'Sebastia, Nablus',
    );

    expect(result.source).toBe('external');
    expect(result.results).toHaveLength(1);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('should return cached results for repeated searches', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [
        {
          place_id: 1,
          display_name: 'Sebastia, Nablus',
          lat: '32.276',
          lon: '35.197',
        },
      ],
    });

    global.fetch = mockFetch as unknown as typeof fetch;

    await service.search('Sebastia, Nablus');
    const result = await service.search('Sebastia, Nablus');

    expect(result.source).toBe('cache');
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});
