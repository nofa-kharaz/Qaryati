
import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
} from '@nestjs/common';
import { PartialType } from '@nestjs/mapped-types';
import { ReferencesService } from './references.service';
import { CreateReferenceDto } from './dto/create-reference.dto';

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
  create(@Body() body: CreateReferenceDto) {
    return this.referencesService.create(body);
  }

  // READ - Get all references
  @Get()
  findAll() {
    return this.referencesService.findAll();
  }

  // READ - Get one reference
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.referencesService.findOne(id);
  }

  // UPDATE - Modify a reference
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() body: UpdateReferenceDto,
  ) {
    return this.referencesService.update(id, body);
  }

  // DELETE - Remove a reference
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.referencesService.remove(id);
  }
}
