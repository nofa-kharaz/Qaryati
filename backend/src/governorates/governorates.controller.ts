
import { Controller, Get, Param } from '@nestjs/common';
import { GovernoratesService } from './governorates.service';

@Controller('api/v1/governorates')
export class GovernoratesController {
  constructor(
    private readonly governoratesService: GovernoratesService,
  ) {}

  // Get all governorates
  @Get()
  findAll() {
    return this.governoratesService.findAll();
  }

  // Get governorate by ID
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.governoratesService.findOne(id);
  }
}
