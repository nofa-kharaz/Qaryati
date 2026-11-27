
import {
  IsOptional,
  IsString,
  IsInt,
  IsIn,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class HistoricalSearchDto {
  @IsOptional()
  @IsString()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  eventTitle?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  fromYear?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  toYear?: number;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  periodLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  landmarkName?: string;

  @IsOptional()
  @IsIn([
    'archaeological',
    'historical',
    'religious',
    'spring',
    'traditional_building',
    'viewpoint',
    'other',
  ])
  landmarkType?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  page: number = 0;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  size: number = 10;
}
