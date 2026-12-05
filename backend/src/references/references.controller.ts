import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { PartialType } from '@nestjs/mapped-types';
import { ReferencesService } from './references.service';
import { CreateReferenceDto } from './dto/create-reference.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

export class UpdateReferenceDto extends PartialType(
  CreateReferenceDto,
) {}

@Controller('api/v1/references')
export class ReferencesController {
  constructor(
    private readonly referencesService: ReferencesService,
  ) {}

  // CREATE - Add a reference
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  create(@Body() body: CreateReferenceDto) {
    return this.referencesService.create(body);
  }

  // READ - Get one reference
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.referencesService.findOne(id);
  }

  // UPDATE - Modify a reference
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'editor')
  update(
    @Param('id') id: string,
    @Body() body: UpdateReferenceDto,
  ) {
    return this.referencesService.update(id, body);
  }

  // DELETE - Remove a reference
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  remove(@Param('id') id: string) {
    return this.referencesService.remove(id);
  }
}