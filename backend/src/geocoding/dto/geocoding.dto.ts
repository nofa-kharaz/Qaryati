import { Transform, TransformFnParams } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Min,
} from 'class-validator';

const trim = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class SearchGeocodingDto {
  @Transform(trim)
  @IsString()
  @Length(2, 150)
  q: string;
}

export class VillageGeocodingDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(2, 150)
  q?: string;
}

export class ApplyLocationDto extends VillageGeocodingDto {
  @IsInt()
  @Min(1)
  placeId: number;

  @IsOptional()
  @IsBoolean()
  overwrite?: boolean;
}