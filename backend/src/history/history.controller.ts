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
import { HistoryService } from './history.service';
import { CreateHistoryDto } from './dto/create-history.dto';
import { UpdateHistoryDto } from './dto/update-history.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('api/v1/villages/:villageId/history')
export class HistoryController {
  constructor(
    private readonly historyService: HistoryService,
  ) {}

  // CREATE
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  create(
    @Param('villageId') villageId: string,
    @Body() dto: CreateHistoryDto,
  ) {
    return this.historyService.create(
      villageId,
      dto.overview,
      dto.referenceId,
    );
  }

  // READ
  @Get()
  findByVillage(
    @Param('villageId') villageId: string,
  ) {
    return this.historyService.findByVillage(villageId);
  }

  // UPDATE
  @Patch()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  update(
    @Param('villageId') villageId: string,
    @Body() dto: UpdateHistoryDto,
  ) {
    return this.historyService.update(villageId, dto);
  }

  // DELETE
  @Delete()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('villageId') villageId: string,
  ) {
    return this.historyService.remove(villageId);
  }
}