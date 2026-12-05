import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Reference } from '../references/references.entity';
import { Crop } from '../crops/crop.entity';
import { Landmark } from '../landmarks/landmark.entity';
import { Heritage } from '../heritage/heritage.entity';
import { HistoricalEvent } from '../historical-events/historical-event.entity';
import { VillagesModule } from '../villages/villages.module';
import { ListingController } from './listing.controller';
import { ListingService } from './listing.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Reference,
      Crop,
      Landmark,
      Heritage,
      HistoricalEvent,
    ]),
    VillagesModule,
  ],
  controllers: [ListingController],
  providers: [ListingService],
})
export class ListingModule {}