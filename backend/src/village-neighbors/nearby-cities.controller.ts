import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { NearbyCitiesService } from './nearby-cities.service';
import { AddNearbyCityDto } from './dto/add-nearby-city.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import type { AuthRequest } from '../auth/auth-request';

@Controller('api/v1/villages/:villageId/cities')
export class NearbyCitiesController {
  constructor(private readonly citiesService: NearbyCitiesService) {}

  @Get()
  findByVillage(@Param('villageId') villageId: string) {
    return this.citiesService.findByVillage(villageId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  add(
    @Param('villageId') villageId: string,
    @Body() dto: AddNearbyCityDto,
    @Req() req: AuthRequest,
  ) {
    return this.citiesService.add(villageId, dto, req.user.userId);
  }

  @Delete(':cityId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(204)
  remove(
    @Param('villageId') villageId: string,
    @Param('cityId') cityId: string,
    @Req() req: AuthRequest,
  ) {
    return this.citiesService.remove(villageId, cityId, req.user.userId);
  }
}