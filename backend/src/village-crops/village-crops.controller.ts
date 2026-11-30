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
import { VillageCropsService } from './village-crops.service';
import { CreateVillageCropDto } from './dto/create-village-crop.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import type { AuthRequest } from '../auth/auth-request';

@Controller('api/v1/villages/:villageId/crops')
export class VillageCropsController {
  constructor(private readonly villageCropsService: VillageCropsService) {}

  @Get()
  findByVillage(@Param('villageId') villageId: string) {
    return this.villageCropsService.findByVillage(villageId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  create(
    @Param('villageId') villageId: string,
    @Body() dto: CreateVillageCropDto,
    @Req() req: AuthRequest,
  ) {
    return this.villageCropsService.create(villageId, dto, req.user.userId);
  }

  @Delete(':cropId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  @HttpCode(204)
  remove(
    @Param('villageId') villageId: string,
    @Param('cropId') cropId: string,
    @Req() req: AuthRequest,
  ) {
    return this.villageCropsService.remove(villageId, cropId, req.user.userId);
  }
}