import {
  Controller,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';

import { LandmarksService } from './landmarks.service';
import { CreateLandmarkDto } from './dto/create-landmark.dto';
import { UpdateLandmarkDto } from './dto/update-landmark.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('api/v1')
export class LandmarksController {
  constructor(
    private readonly landmarksService: LandmarksService,
  ) {}

  // CREATE
  @Post('villages/:villageId/landmarks')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  create(
    @Param('villageId') villageId: string,
    @Body() dto: CreateLandmarkDto,
  ) {
    return this.landmarksService.create(villageId, dto);
  }

  // UPDATE
  @Patch('landmarks/:landmarkId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  update(
    @Param('landmarkId') landmarkId: string,
    @Body() dto: UpdateLandmarkDto,
  ) {
    return this.landmarksService.update(landmarkId, dto);
  }

  // DELETE
  @Delete('landmarks/:landmarkId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('landmarkId') landmarkId: string,
  ) {
    return this.landmarksService.remove(landmarkId);
  }
}