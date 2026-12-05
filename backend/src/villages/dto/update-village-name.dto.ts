import { PartialType } from '@nestjs/mapped-types';
import { CreateVillageNameDto } from './create-village-name.dto';

export class UpdateVillageNameDto extends PartialType(CreateVillageNameDto, {
  skipNullProperties: false,
}) {}