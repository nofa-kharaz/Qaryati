
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { HistoryService } from './history.service';
import { CreateHistoryDto } from './dto/create-history.dto';

@Controller('api/v1/villages/:villageId/history')
export class HistoryController {
  constructor(
    private readonly historyService: HistoryService,
  ) {}

  // CREATE
  @Post()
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
  update(
    @Param('villageId') villageId: string,
    @Body() dto: Partial<CreateHistoryDto>,
  ) {
    return this.historyService.update(villageId, dto);
  }

  // DELETE
  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('villageId') villageId: string,
  ) {
    return this.historyService.remove(villageId);
  }
}
