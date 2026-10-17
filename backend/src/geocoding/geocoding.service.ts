
import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

interface NominatimPlace {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

@Injectable()
export class GeocodingService {
  private readonly cache = new Map<
    string,
    { expires: number; data: unknown[] }
  >();

  private readonly cacheDuration = 24 * 60 * 60 * 1000;
  private lastRequestTime = 0;

  async search(query: string) {
    const name = query?.trim();

    if (!name || name.length < 2 || name.length > 150) {
      throw new BadRequestException(
        'Search query must contain 2 to 150 characters',
      );
    }

    const key = name.toLowerCase();
    const cached = this.cache.get(key);

    if (cached && cached.expires > Date.now()) {
      return {
        source: 'cache',
        results: cached.data,
      };
    }

    const userAgent = process.env.NOMINATIM_USER_AGENT;

    if (!userAgent) {
      throw new ServiceUnavailableException(
        'Geocoding provider is not configured',
      );
    }

    // Limit requests to the public API
    if (Date.now() - this.lastRequestTime < 1100) {
      throw new HttpException(
        'Please wait before searching again',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    this.lastRequestTime = Date.now();

    const url = new URL(
      'https://nominatim.openstreetmap.org/search',
    );

    url.searchParams.set('q', name);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('limit', '5');
    url.searchParams.set('addressdetails', '1');

    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': userAgent,
          Accept: 'application/json',
          'Accept-Language': 'ar,en',
        },
        signal: AbortSignal.timeout(5000),
      });

      if (response.status === 429) {
        throw new HttpException(
          'External geocoding rate limit reached',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      if (!response.ok) {
        throw new BadGatewayException(
          'External geocoding service failed',
        );
      }

      const places =
        (await response.json()) as NominatimPlace[];

      if (!Array.isArray(places)) {
        throw new BadGatewayException(
          'Invalid external geocoding response',
        );
      }

      const results = places.map((place) => ({
        displayName: place.display_name,
        latitude: Number(place.lat),
        longitude: Number(place.lon),
        source: 'OpenStreetMap Nominatim',
      }));

      // Keep cache memory bounded
      if (this.cache.size >= 100) {
        this.cache.clear();
      }

      this.cache.set(key, {
        expires: Date.now() + this.cacheDuration,
        data: results,
      });

      return {
        source: 'external',
        results,
      };
    } catch (error) {
      if (
        (error instanceof HttpException &&
          error.getStatus() === HttpStatus.TOO_MANY_REQUESTS) ||
        error instanceof BadGatewayException
      ) {
        throw error;
      }

      throw new ServiceUnavailableException(
        'Geocoding service is temporarily unavailable',
      );
    }
  }
}
