import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { FacilitiesService } from './facilities.service';
import { CreateFacilityDto } from './dto/create-facility.dto';

@Controller('api/v1')
export class FacilitiesController {
  constructor(private readonly facilitiesService: FacilitiesService) {}

  @Get('villages/:villageId/facilities')
  findByVillage(@Param('villageId') villageId: string) {
    return this.facilitiesService.findByVillage(villageId);
  }

  @Post('villages/:villageId/facilities')
  create(
    @Param('villageId') villageId: string,
    @Body() dto: CreateFacilityDto,
  ) {
    return this.facilitiesService.create(villageId, dto);
  }

  @Patch('facilities/:facilityId')
  update(
    @Param('facilityId') facilityId: string,
    @Body() dto: Partial<CreateFacilityDto>,
  ) {
    return this.facilitiesService.update(facilityId, dto);
  }

  @Delete('facilities/:facilityId')
  @HttpCode(204)
  remove(@Param('facilityId') facilityId: string) {
    return this.facilitiesService.remove(facilityId);
  }
}