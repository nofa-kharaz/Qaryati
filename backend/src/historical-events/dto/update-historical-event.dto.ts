import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  MaxLength,
  IsNumberString,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateHistoricalEventDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  startYear?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  endYear?: number;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  periodLabel?: string;

  @IsOptional()
  @IsNumberString()
  referenceId?: string;
}