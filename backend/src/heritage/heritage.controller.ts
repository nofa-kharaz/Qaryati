import {
  Controller,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';

import { HeritageService } from './heritage.service';
import { CreateHeritageDto } from './dto/create-heritage.dto';
import { UpdateHeritageDto } from './dto/update-heritage.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('api/v1')
export class HeritageController {
  constructor(
    private readonly heritageService: HeritageService,
  ) {}

  // CREATE
  @Post('villages/:villageId/heritage')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  create(
    @Param('villageId') villageId: string,
    @Body() dto: CreateHeritageDto,
  ) {
    return this.heritageService.create(villageId, dto);
  }

  // UPDATE
  @Patch('heritage/:heritageId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  update(
    @Param('heritageId') heritageId: string,
    @Body() dto: UpdateHeritageDto,
  ) {
    return this.heritageService.update(heritageId, dto);
  }

  // DELETE
  @Delete('heritage/:heritageId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('heritageId') heritageId: string,
  ) {
    return this.heritageService.remove(heritageId);
  }
}