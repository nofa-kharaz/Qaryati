import {
  BadGatewayException,
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { Village } from '../villages/village.entity';
import { VillagesService } from '../villages/villages.service';
import { ApplyLocationDto } from './dto/geocoding.dto';
import {
  GEOCODING_PROVIDER,
  GeocodingProviderError,
} from './providers/geocoding-provider';
import type {
  GeocodingPlace,
  GeocodingProvider,
} from './providers/geocoding-provider';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 100;

@Injectable()
export class GeocodingService {
  private readonly cache = new Map<
    string,
    { expires: number; results: GeocodingPlace[] }
  >();

  constructor(
    @Inject(GEOCODING_PROVIDER)
    private readonly provider: GeocodingProvider,
    private readonly villagesService: VillagesService,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
  ) {}

  async search(query: string) {
    const key = query.toLowerCase();
    const cached = this.cache.get(key);

    if (cached && cached.expires > Date.now()) {
      return this.toResponse('cache', cached.results);
    }

    let results: GeocodingPlace[];
    try {
      results = await this.provider.search(query);
    } catch (error) {
      throw this.toHttpError(error);
    }

    // Keep memory bounded: drop the oldest entry
    this.cache.delete(key);
    if (this.cache.size >= CACHE_MAX_ENTRIES) {
      this.cache.delete(this.cache.keys().next().value as string);
    }
    this.cache.set(key, { expires: Date.now() + CACHE_TTL_MS, results });

    return this.toResponse('external', results);
  }

  // Location suggestions for a village. Nothing is saved here.
  async suggestForVillage(villageId: string, q?: string) {
    const village = await this.villagesService.findOne(villageId);
    const query = q ?? this.defaultQuery(village);

    return {
      villageId,
      query,
      currentLocation: {
        latitude: village.latitude,
        longitude: village.longitude,
      },
      ...(await this.search(query)),
    };
  }

  // Save one suggestion chosen by an editor. Coordinates come from the
  // provider (not from the client) and existing values are never replaced
  // unless overwrite is true.
  async applyToVillage(villageId: string, dto: ApplyLocationDto) {
    const current = await this.villagesService.findOne(villageId);
    const query = dto.q ?? this.defaultQuery(current);
    const { results } = await this.search(query);
    const place = results.find((item) => item.placeId === dto.placeId);

    if (!place) {
      throw new NotFoundException('Place not found in the search results');
    }

    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Village);
      const village = await repository.findOne({
        where: { id: villageId, deletedAt: IsNull() },
        lock: { mode: 'pessimistic_write' },
      });

      if (!village) {
        throw new NotFoundException('Village not found');
      }

      const hasLocation =
        village.latitude !== null || village.longitude !== null;

      if (hasLocation && !dto.overwrite) {
        throw new ConflictException(
          'Village already has coordinates. Send overwrite=true to replace them',
        );
      }

      const before = {
        latitude: village.latitude,
        longitude: village.longitude,
      };

      village.latitude = place.latitude.toFixed(7);
      village.longitude = place.longitude.toFixed(7);
      const saved = await repository.save(village);

      // The audit log keeps where the new coordinates came from
      await this.auditService.logChange(
        {
          entityType: 'villages',
          entityId: saved.id,
          action: 'UPDATE',
          changeDetails: {
            before,
            after: {
              latitude: saved.latitude,
              longitude: saved.longitude,
            },
            source: {
              provider: this.provider.name,
              placeId: place.placeId,
              displayName: place.displayName,
              query,
            },
          },
        },
        manager,
      );

      return saved;
    });
  }

  private defaultQuery(village: Village): string {
    return `${village.nameEn || village.nameAr}, Palestine`;
  }

  private toResponse(source: 'cache' | 'external', results: GeocodingPlace[]) {
    return { source, provider: this.provider.name, results };
  }

  private toHttpError(error: unknown): HttpException {
    const kind =
      error instanceof GeocodingProviderError ? error.kind : 'unavailable';

    switch (kind) {
      case 'rate-limited':
        return new HttpException(
          'Geocoding rate limit reached, try again shortly',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      case 'bad-response':
        return new BadGatewayException('External geocoding service failed');
      case 'not-configured':
        return new ServiceUnavailableException(
          'Geocoding provider is not configured',
        );
      default:
        return new ServiceUnavailableException(
          'Geocoding service is temporarily unavailable',
        );
    }
  }
}