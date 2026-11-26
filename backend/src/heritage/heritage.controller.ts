
import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { HeritageService } from './heritage.service';
import { CreateHeritageDto } from './dto/create-heritage.dto';
import { UpdateHeritageDto } from './dto/update-heritage.dto';

@Controller('api/v1')
export class HeritageController {
  constructor(
    private readonly heritageService: HeritageService,
  ) {}

  // CREATE
  @Post('villages/:villageId/heritage')
  create(
    @Param('villageId') villageId: string,
    @Body() dto: CreateHeritageDto,
  ) {
    return this.heritageService.create(villageId, dto);
  }

  // READ
  @Get('villages/:villageId/heritage')
  findByVillage(
    @Param('villageId') villageId: string,
  ) {
    return this.heritageService.findByVillage(villageId);
  }

  // UPDATE
  @Patch('heritage/:heritageId')
  update(
    @Param('heritageId') heritageId: string,
    @Body() dto: UpdateHeritageDto,
  ) {
    return this.heritageService.update(heritageId, dto);
  }

  // DELETE
  @Delete('heritage/:heritageId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('heritageId') heritageId: string,
  ) {
    return this.heritageService.remove(heritageId);
  }
}
