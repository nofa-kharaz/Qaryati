// The rest of the application depends only on this contract.
// Replacing the provider means writing one new class and changing the module.
export const GEOCODING_PROVIDER = 'GEOCODING_PROVIDER';

export interface GeocodingPlace {
  placeId: number;
  displayName: string;
  latitude: number;
  longitude: number;
}

export interface GeocodingProvider {
  readonly name: string;
  search(query: string): Promise<GeocodingPlace[]>;
}

export type GeocodingErrorKind =
  | 'not-configured'
  | 'rate-limited'
  | 'unavailable'
  | 'bad-response';

export class GeocodingProviderError extends Error {
  constructor(
    readonly kind: GeocodingErrorKind,
    message: string,
  ) {
    super(message);
  }
}