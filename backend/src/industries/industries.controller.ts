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
import { IndustriesService } from './industries.service';
import { CreateIndustryDto } from './dto/create-industry.dto';
import { UpdateIndustryDto } from './dto/update-industry.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import type { AuthRequest } from '../auth/auth-request';

@Controller('api/v1')
export class IndustriesController {
  constructor(private readonly industriesService: IndustriesService) {}

  @Get('villages/:villageId/industries')
  findByVillage(@Param('villageId') villageId: string) {
    return this.industriesService.findByVillage(villageId);
  }

  @Post('villages/:villageId/industries')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  create(
    @Param('villageId') villageId: string,
    @Body() dto: CreateIndustryDto,
    @Req() req: AuthRequest,
  ) {
    return this.industriesService.create(villageId, dto, req.user.userId);
  }

  @Patch('industries/:industryId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  update(
    @Param('industryId') industryId: string,
    @Body() dto: UpdateIndustryDto,
    @Req() req: AuthRequest,
  ) {
    return this.industriesService.update(industryId, dto, req.user.userId);
  }

  @Delete('industries/:industryId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(204)
  remove(@Param('industryId') industryId: string, @Req() req: AuthRequest) {
    return this.industriesService.remove(industryId, req.user.userId);
  }
}