
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Village } from '../villages/village.entity';
import { HistoricalSearchService } from './historical-search.service';
import { HistoricalSearchController } from './historical-search.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Village]),
  ],
  controllers: [HistoricalSearchController],
  providers: [HistoricalSearchService],
  exports: [HistoricalSearchService],
})
export class HistoricalSearchModule {}
