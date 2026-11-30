
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  MaxLength,
  IsNumberString,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateHistoricalEventDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title?: string;

  @IsOptional()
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
