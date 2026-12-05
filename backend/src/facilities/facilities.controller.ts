import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { FacilitiesService } from './facilities.service';
import { CreateFacilityDto } from './dto/create-facility.dto';
import { UpdateFacilityDto } from './dto/update-facility.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import type { AuthRequest } from '../auth/auth-request';

@Controller('api/v1')
export class FacilitiesController {
  constructor(private readonly facilitiesService: FacilitiesService) {}

  @Get('villages/:villageId/facilities')
  findByVillage(@Param('villageId') villageId: string) {
    return this.facilitiesService.findByVillage(villageId);
  }

  @Post('villages/:villageId/facilities')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  create(
    @Param('villageId') villageId: string,
    @Body() dto: CreateFacilityDto,
    @Req() req: AuthRequest,
  ) {
    return this.facilitiesService.create(villageId, dto, req.user.userId);
  }

  @Patch('facilities/:facilityId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  update(
    @Param('facilityId') facilityId: string,
    @Body() dto: UpdateFacilityDto,
    @Req() req: AuthRequest,
  ) {
    return this.facilitiesService.update(facilityId, dto, req.user.userId);
  }

  @Delete('facilities/:facilityId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(204)
  remove(@Param('facilityId') facilityId: string, @Req() req: AuthRequest) {
    return this.facilitiesService.remove(facilityId, req.user.userId);
  }
}