import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';

import { VillageNeighborsService } from './village-neighbors.service';
import { AddVillageNeighborDto } from './dto/add-village-neighbor.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('api/v1/villages/:id/nearby')
export class VillageNeighborsController {
  constructor(
    private readonly neighborsService: VillageNeighborsService,
  ) {}

  @Get()
  getNeighbors(@Param('id') id: string) {
    return this.neighborsService.getNeighbors(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  addNeighbor(
    @Param('id') id: string,
    @Body() dto: AddVillageNeighborDto,
  ) {
    return this.neighborsService.addNeighbor(
      id,
      dto.nearbyVillageId,
    );
  }

  @Delete(':nearbyId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  removeNeighbor(
    @Param('id') id: string,
    @Param('nearbyId') nearbyId: string,
  ) {
    return this.neighborsService.removeNeighbor(
      id,
      nearbyId,
    );
  }
}