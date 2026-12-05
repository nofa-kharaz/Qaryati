import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Village } from './village.entity';
import { VillageName } from './village-name.entity';
import { VillageNeighbor } from '../village-neighbors/village-neighbor.entity';
import { NearbyCity } from '../village-neighbors/nearby-city.entity';
import { AuditModule } from '../audit/audit.module';

import { VillagesController } from './villages.controller';
import { VillageNamesController } from './village-names.controller';
import { VillageNeighborsController } from '../village-neighbors/village-neighbors.controller';
import { NearbyCitiesController } from '../village-neighbors/nearby-cities.controller';

import { VillagesService } from './villages.service';
import { VillageNamesService } from './village-names.service';
import { VillageNeighborsService } from '../village-neighbors/village-neighbors.service';
import { NearbyCitiesService } from '../village-neighbors/nearby-cities.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Village,
      VillageName,
      VillageNeighbor,
      NearbyCity,
    ]),
    AuditModule,
  ],
  controllers: [
    VillagesController,
    VillageNamesController,
    VillageNeighborsController,
    NearbyCitiesController,
  ],
  providers: [
    VillagesService,
    VillageNamesService,
    VillageNeighborsService,
    NearbyCitiesService,
  ],
  exports: [
    VillagesService,
    VillageNamesService,
    VillageNeighborsService,
  ],
})
export class VillagesModule {}