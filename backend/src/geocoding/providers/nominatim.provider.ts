import { Injectable, Logger } from '@nestjs/common';
import {
  GeocodingPlace,
  GeocodingProvider,
  GeocodingProviderError,
} from './geocoding-provider';

interface NominatimPlace {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

const DEFAULT_URL = 'https://nominatim.openstreetmap.org';
const DEFAULT_TIMEOUT_MS = 5000;
// The public Nominatim policy allows at most one request per second
const MIN_INTERVAL_MS = 1100;
const MAX_QUEUE_WAIT_MS = 5000;
const MAX_ATTEMPTS = 2;

@Injectable()
export class NominatimProvider implements GeocodingProvider {
  readonly name = 'OpenStreetMap Nominatim';

  private readonly logger = new Logger(NominatimProvider.name);
  private nextSlot = 0;

  async search(query: string): Promise<GeocodingPlace[]> {
    const userAgent = process.env.NOMINATIM_USER_AGENT;

    if (!userAgent) {
      throw new GeocodingProviderError(
        'not-configured',
        'NOMINATIM_USER_AGENT is missing',
      );
    }

    const url = new URL(
      '/search',
      process.env.NOMINATIM_BASE_URL || DEFAULT_URL,
    );
    url.searchParams.set('q', query);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('limit', '5');

    // A search is a read, so repeating it is safe. Only temporary failures
    // (network, timeout, 5xx) are retried, and only once.
    for (let attempt = 1; ; attempt++) {
      await this.waitForSlot();

      try {
        return await this.request(url, userAgent);
      } catch (error) {
        const temporary =
          error instanceof GeocodingProviderError &&
          error.kind === 'unavailable';

        if (!temporary || attempt >= MAX_ATTEMPTS) throw error;

        this.logger.warn(`Attempt ${attempt} failed, retrying`);
      }
    }
  }

  // Space outgoing requests; refuse when the queue becomes too long
  private async waitForSlot(): Promise<void> {
    const now = Date.now();
    const start = Math.max(now, this.nextSlot);

    if (start - now > MAX_QUEUE_WAIT_MS) {
      throw new GeocodingProviderError('rate-limited', 'Queue is full');
    }

    this.nextSlot = start + MIN_INTERVAL_MS;

    if (start > now) {
      await new Promise((resolve) => setTimeout(resolve, start - now));
    }
  }

  private async request(
    url: URL,
    userAgent: string,
  ): Promise<GeocodingPlace[]> {
    const timeout = Number(
      process.env.GEOCODING_TIMEOUT_MS || DEFAULT_TIMEOUT_MS,
    );
    let response: Response;

    try {
      response = await fetch(url, {
        headers: {
          'User-Agent': userAgent,
          Accept: 'application/json',
          'Accept-Language': 'ar,en',
        },
        signal: AbortSignal.timeout(timeout),
      });
    } catch {
      throw new GeocodingProviderError(
        'unavailable',
        'Network error or timeout',
      );
    }

    if (response.status === 429) {
      throw new GeocodingProviderError('rate-limited', 'Provider limit hit');
    }
    if (response.status >= 500) {
      throw new GeocodingProviderError('unavailable', 'Provider server error');
    }
    if (!response.ok) {
      throw new GeocodingProviderError('bad-response', 'Request rejected');
    }

    const places = (await response.json().catch(() => null)) as
      | NominatimPlace[]
      | null;

    if (!Array.isArray(places)) {
      throw new GeocodingProviderError('bad-response', 'Unexpected body');
    }

    return places.map((place) => ({
      placeId: place.place_id,
      displayName: place.display_name,
      latitude: Number(place.lat),
      longitude: Number(place.lon),
    }));
  }
}