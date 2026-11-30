
import { Controller, Get, Query } from '@nestjs/common';

import { HistoricalSearchService } from './historical-search.service';
import { HistoricalSearchDto } from './dto/historical-search.dto';

@Controller('api/v1/historical-search')
export class HistoricalSearchController {
  constructor(
    private readonly historicalSearchService: HistoricalSearchService,
  ) {}

  @Get()
  search(@Query() query: HistoricalSearchDto) {
    return this.historicalSearchService.search(query);
  }
}
