
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { LandmarksService } from './landmarks.service';
import { CreateLandmarkDto } from './dto/create-landmark.dto';
import { UpdateLandmarkDto } from './dto/update-landmark.dto';

@Controller('api/v1')
export class LandmarksController {
  constructor(
    private readonly landmarksService: LandmarksService,
  ) {}

  // CREATE
  @Post('villages/:villageId/landmarks')
  create(
    @Param('villageId') villageId: string,
    @Body() dto: CreateLandmarkDto,
  ) {
    return this.landmarksService.create(villageId, dto);
  }

  // READ
  @Get('villages/:villageId/landmarks')
  findByVillage(
    @Param('villageId') villageId: string,
  ) {
    return this.landmarksService.findByVillage(villageId);
  }

  // UPDATE
  @Patch('landmarks/:landmarkId')
  update(
    @Param('landmarkId') landmarkId: string,
    @Body() dto: UpdateLandmarkDto,
  ) {
    return this.landmarksService.update(landmarkId, dto);
  }

  // DELETE
  @Delete('landmarks/:landmarkId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('landmarkId') landmarkId: string,
  ) {
    return this.landmarksService.remove(landmarkId);
  }
}
