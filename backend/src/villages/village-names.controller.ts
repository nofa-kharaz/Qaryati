import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';

import { VillageNamesService } from './village-names.service';
import { CreateVillageNameDto } from './dto/create-village-name.dto';
import { UpdateVillageNameDto } from './dto/update-village-name.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('api/v1')
export class VillageNamesController {
  constructor(
    private readonly villageNamesService: VillageNamesService,
  ) {}

  // Add a new name to a village
  @Post('villages/:villageId/names')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  create(
    @Param('villageId') villageId: string,
    @Body() dto: CreateVillageNameDto,
  ) {
    return this.villageNamesService.create(villageId, dto);
  }

  // Get all names of a village
  @Get('villages/:villageId/names')
  findAll(@Param('villageId') villageId: string) {
    return this.villageNamesService.findAll(villageId);
  }

  // Get one village name
  @Get('village-names/:id')
  findOne(@Param('id') id: string) {
    return this.villageNamesService.findOne(id);
  }

  // Update a village name
  @Patch('village-names/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateVillageNameDto,
  ) {
    return this.villageNamesService.update(id, dto);
  }

  // Delete a village name
  @Delete('village-names/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string) {
    await this.villageNamesService.remove(id);
  }
}