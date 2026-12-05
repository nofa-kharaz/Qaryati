import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import {
  ApplyLocationDto,
  SearchGeocodingDto,
  VillageGeocodingDto,
} from './dto/geocoding.dto';
import { GeocodingService } from './geocoding.service';

// Stricter than the global limit because these routes reach an external API
@Throttle({ default: { limit: 10, ttl: 60000 } })
@Controller('api/v1')
export class GeocodingController {
  constructor(private readonly geocodingService: GeocodingService) {}

  @Get('geocoding/search')
  search(@Query() query: SearchGeocodingDto) {
    return this.geocodingService.search(query.q);
  }

  @Get('villages/:villageId/geocoding')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  suggest(
    @Param('villageId') villageId: string,
    @Query() query: VillageGeocodingDto,
  ) {
    return this.geocodingService.suggestForVillage(villageId, query.q);
  }

  @Post('villages/:villageId/geocoding/apply')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  apply(
    @Param('villageId') villageId: string,
    @Body() dto: ApplyLocationDto,
  ) {
    return this.geocodingService.applyToVillage(villageId, dto);
  }
}