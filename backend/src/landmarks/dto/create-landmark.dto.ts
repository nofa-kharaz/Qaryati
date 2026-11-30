
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsNumberString,
  MaxLength,
  IsIn,
} from 'class-validator';

export class CreateLandmarkDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsString()
  @IsNotEmpty()
  @IsIn([
    'archaeological',
    'historical',
    'religious',
    'spring',
    'traditional_building',
    'viewpoint',
    'other',
  ])
  type: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  locationDescription?: string;

  @IsOptional()
  @IsNumberString()
  referenceId?: string;
}
