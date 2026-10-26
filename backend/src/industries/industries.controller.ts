import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { IndustriesService } from './industries.service';
import { CreateIndustryDto } from './dto/create-industry.dto';

@Controller('api/v1')
export class IndustriesController {
  constructor(private readonly industriesService: IndustriesService) {}

  @Get('villages/:villageId/industries')
  findByVillage(@Param('villageId') villageId: string) {
    return this.industriesService.findByVillage(villageId);
  }

  @Post('villages/:villageId/industries')
  create(
    @Param('villageId') villageId: string,
    @Body() dto: CreateIndustryDto,
  ) {
    return this.industriesService.create(villageId, dto);
  }

  @Patch('industries/:industryId')
  update(
    @Param('industryId') industryId: string,
    @Body() dto: Partial<CreateIndustryDto>,
  ) {
    return this.industriesService.update(industryId, dto);
  }

  @Delete('industries/:industryId')
  @HttpCode(204)
  remove(@Param('industryId') industryId: string) {
    return this.industriesService.remove(industryId);
  }
}