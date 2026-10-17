
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsIn,
  IsInt,
  Min,
  Max,
  MaxLength,
  Matches,
  ValidateIf,
} from 'class-validator';

export class CreateVillageNameDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  languageCode?: string;

  @IsString()
  @IsIn(['FORMER', 'ALTERNATIVE', 'HISTORICAL', 'TRANSLITERATION'])
  nameType: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2100)
  validFromYear?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2100)
  validToYear?: number;

  @IsOptional()
  @IsString()
  @Matches(/^[1-9]\d*$/, {
    message: 'referenceId must be a positive integer string',
  })
  referenceId?: string;
}
