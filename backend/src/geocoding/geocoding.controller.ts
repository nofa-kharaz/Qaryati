
import {
  Controller,
  Get,
  Query,
} from '@nestjs/common';

import { GeocodingService } from './geocoding.service';

@Controller('api/v1/geocoding')
export class GeocodingController {
  constructor(
    private readonly geocodingService: GeocodingService,
  ) {}

  @Get('search')
  search(@Query('q') query: string) {
    return this.geocodingService.search(query);
  }
}
