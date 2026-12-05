import {
  Body,
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';

import { PartialType } from '@nestjs/mapped-types';
import { PopulationService } from './population.service';
import { CreatePopulationDto } from './dto/create-population.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import type { AuthRequest } from '../auth/auth-request';
import { VerifyPopulationDto } from './dto/verify-population.dto';

export class UpdatePopulationDto extends PartialType(CreatePopulationDto, {
  skipNullProperties: false,
}) {}

@Controller('api/v1')
export class PopulationController {
  constructor(
    private readonly populationService: PopulationService,
  ) {}

  // CREATE - Add population record
  @Post('villages/:villageId/population')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  async create(
    @Param('villageId') villageId: string,
    @Body() body: CreatePopulationDto,
  ) {
    return this.populationService.create(
      villageId,
      body.year,
      body.population,
      body.referenceId,
    );
  }

  // READ - Get population records for a village
  @Get('villages/:villageId/population')
  async findByVillage(
    @Param('villageId') villageId: string,
  ) {
    return this.populationService.findByVillage(villageId);
  }

  // TRENDS - Calculate population changes
  @Get('villages/:villageId/population/trends')
  async getTrends(
    @Param('villageId') villageId: string,
  ) {
    return this.populationService.getTrends(villageId);
  }

  // UPDATE - Modify population record
  @Patch('population/:recordId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  async update(
    @Param('recordId') recordId: string,
    @Body() body: UpdatePopulationDto,
  ) {
    return this.populationService.update(recordId, body);
  }

  // VERIFY - Admin only
  @Patch('population/:recordId/verification')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async verify(
    @Param('recordId') recordId: string,
    @Body() body: VerifyPopulationDto,
    @Req() req: AuthRequest,
  ) {
    return this.populationService.verify(
      recordId,
      body.status,
      req.user.userId,
    );
  }

  // DELETE - Remove population record
  @Delete('population/:recordId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async remove(
    @Param('recordId') recordId: string,
  ) {
    await this.populationService.remove(recordId);
    return {
      message: 'Population record deleted successfully',
    };
  }
}