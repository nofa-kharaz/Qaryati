import { Module } from '@nestjs/common';

import { AuditModule } from '../audit/audit.module';
import { VillagesModule } from '../villages/villages.module';
import { GeocodingController } from './geocoding.controller';
import { GeocodingService } from './geocoding.service';
import { GEOCODING_PROVIDER } from './providers/geocoding-provider';
import { NominatimProvider } from './providers/nominatim.provider';

@Module({
  imports: [VillagesModule, AuditModule],
  controllers: [GeocodingController],
  providers: [
    GeocodingService,
    // Change useClass to switch to another geocoding provider
    { provide: GEOCODING_PROVIDER, useClass: NominatimProvider },
  ],
})
export class GeocodingModule {}