
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { HistoricalEventsService } from './historical-events.service';
import { CreateHistoricalEventDto } from './dto/create-historical-event.dto';
import { UpdateHistoricalEventDto } from './dto/update-historical-event.dto';

@Controller('api/v1')
export class HistoricalEventsController {
  constructor(
    private readonly historicalEventsService: HistoricalEventsService,
  ) {}

  // CREATE
  @Post('villages/:villageId/events')
  create(
    @Param('villageId') villageId: string,
    @Body() dto: CreateHistoricalEventDto,
  ) {
    return this.historicalEventsService.create(villageId, dto);
  }

  // READ
  @Get('villages/:villageId/events')
  findByVillage(
    @Param('villageId') villageId: string,
  ) {
    return this.historicalEventsService.findByVillage(villageId);
  }

  // UPDATE
  @Patch('events/:eventId')
  update(
    @Param('eventId') eventId: string,
    @Body() dto: UpdateHistoricalEventDto,
  ) {
    return this.historicalEventsService.update(eventId, dto);
  }

  // DELETE
  @Delete('events/:eventId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('eventId') eventId: string,
  ) {
    return this.historicalEventsService.remove(eventId);
  }
}
