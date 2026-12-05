import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  IsNumber,
  IsPositive,
  Min,
  Max,
  MaxLength,
  Matches,
} from 'class-validator';

export class CreateVillageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameAr: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  nameEn?: string;

  @IsOptional()
  @IsString()
  nameOrigin?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^[1-9]\d*$/, {
    message: 'governorateId must be a positive integer string',
  })
  governorateId: string;

  @IsOptional()
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number;

  @IsOptional()
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number;

  @IsOptional()
  @IsString()
  locationDescription?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  municipalityName?: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  areaKm2?: number;

  @IsOptional()
  @IsInt()
  elevationM?: number;
}