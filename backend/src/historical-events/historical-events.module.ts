
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { HistoricalEvent } from './historical-event.entity';
import { HistoricalEventsService } from './historical-events.service';
import { HistoricalEventsController } from './historical-events.controller';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([HistoricalEvent]),
    AuditModule,
  ],
  controllers: [HistoricalEventsController],
  providers: [HistoricalEventsService],
  exports: [HistoricalEventsService],
})
export class HistoricalEventsModule {}
