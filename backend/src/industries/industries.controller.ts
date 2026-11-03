import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IndustriesService } from './industries.service';
import { CreateIndustryDto } from './dto/create-industry.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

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
  ) {
    return this.industriesService.create(villageId, dto);
  }

  @Patch('industries/:industryId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  update(
    @Param('industryId') industryId: string,
    @Body() dto: Partial<CreateIndustryDto>,
  ) {
    return this.industriesService.update(industryId, dto);
  }

  @Delete('industries/:industryId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  @HttpCode(204)
  remove(@Param('industryId') industryId: string) {
    return this.industriesService.remove(industryId);
  }
}