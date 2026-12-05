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
  ParseIntPipe,
  Query,
  UseGuards,
} from '@nestjs/common';

import { VillagesService } from './villages.service';
import { CreateVillageDto } from './dto/create-village.dto';
import { UpdateVillageDto } from './dto/update-village.dto';
import { SearchVillagesDto } from './dto/search-villages.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('api/v1/villages')
export class VillagesController {
  constructor(
    private readonly villagesService: VillagesService,
  ) {}

  // Add a new village
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  create(@Body() dto: CreateVillageDto) {
    return this.villagesService.create(dto);
  }

  // Get all villages
  @Get()
  findAll(@Query() query: SearchVillagesDto) {
    return this.villagesService.findAll(query);
  }

  // Get village by ID
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.villagesService.findOne(id);
  }

  // Update village
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateVillageDto,
  ) {
    return this.villagesService.update(id, dto);
  }

  // Soft delete village
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string) {
    await this.villagesService.remove(id);
  }
}