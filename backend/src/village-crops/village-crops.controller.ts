import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
} from '@nestjs/common';
import { VillageCropsService } from './village-crops.service';
import { CreateVillageCropDto } from './dto/create-village-crop.dto';

@Controller('api/v1/villages/:villageId/crops')
export class VillageCropsController {
  constructor(private readonly villageCropsService: VillageCropsService) {}

  @Get()
  findByVillage(@Param('villageId') villageId: string) {
    return this.villageCropsService.findByVillage(villageId);
  }

  @Post()
  create(
    @Param('villageId') villageId: string,
    @Body() dto: CreateVillageCropDto,
  ) {
    return this.villageCropsService.create(villageId, dto);
  }

  @Delete(':cropId')
  @HttpCode(204)
  remove(
    @Param('villageId') villageId: string,
    @Param('cropId') cropId: string,
  ) {
    return this.villageCropsService.remove(villageId, cropId);
  }
}