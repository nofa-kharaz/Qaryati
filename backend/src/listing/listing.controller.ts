import { Controller, Get, Param, Query } from '@nestjs/common';
import { ListingService } from './listing.service';
import {
  ListCropsDto,
  ListEventsDto,
  ListHeritageDto,
  ListLandmarksDto,
  ListReferencesDto,
} from './list-query.dto';

@Controller('api/v1')
export class ListingController {
  constructor(private readonly listingService: ListingService) {}

  @Get('references')
  references(@Query() query: ListReferencesDto) {
    return this.listingService.listReferences(query);
  }

  @Get('crops')
  crops(@Query() query: ListCropsDto) {
    return this.listingService.listCrops(query);
  }

  @Get('villages/:villageId/landmarks')
  landmarks(
    @Param('villageId') villageId: string,
    @Query() query: ListLandmarksDto,
  ) {
    return this.listingService.listLandmarks(villageId, query);
  }

  @Get('villages/:villageId/heritage')
  heritage(
    @Param('villageId') villageId: string,
    @Query() query: ListHeritageDto,
  ) {
    return this.listingService.listHeritage(villageId, query);
  }

  @Get('villages/:villageId/events')
  events(
    @Param('villageId') villageId: string,
    @Query() query: ListEventsDto,
  ) {
    return this.listingService.listEvents(villageId, query);
  }
}