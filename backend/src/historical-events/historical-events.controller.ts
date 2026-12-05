import {
  Controller,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';

import { HistoricalEventsService } from './historical-events.service';
import { CreateHistoricalEventDto } from './dto/create-historical-event.dto';
import { UpdateHistoricalEventDto } from './dto/update-historical-event.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('api/v1')
export class HistoricalEventsController {
  constructor(
    private readonly historicalEventsService: HistoricalEventsService,
  ) {}

  // CREATE
  @Post('villages/:villageId/events')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  create(
    @Param('villageId') villageId: string,
    @Body() dto: CreateHistoricalEventDto,
  ) {
    return this.historicalEventsService.create(villageId, dto);
  }

  // UPDATE
  @Patch('events/:eventId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  update(
    @Param('eventId') eventId: string,
    @Body() dto: UpdateHistoricalEventDto,
  ) {
    return this.historicalEventsService.update(eventId, dto);
  }

  // DELETE
  @Delete('events/:eventId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('eventId') eventId: string,
  ) {
    return this.historicalEventsService.remove(eventId);
  }
}