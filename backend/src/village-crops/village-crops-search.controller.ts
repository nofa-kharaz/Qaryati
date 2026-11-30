import { Controller, Get, Param, Query } from '@nestjs/common';
import { VillageCropsService } from './village-crops.service';
import { SearchByCropDto } from './dto/search-by-crop.dto';

@Controller('api/v1/crops')
export class VillageCropsSearchController {
  constructor(private readonly villageCropsService: VillageCropsService) {}

  @Get(':cropId/villages')
  findVillagesByCrop(
    @Param('cropId') cropId: string,
    @Query() query: SearchByCropDto,
  ) {
    return this.villageCropsService.findVillagesByCrop(cropId, query);
  }
}