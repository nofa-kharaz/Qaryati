
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateReferenceDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  author?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  sourceType: string;

  @IsOptional()
  @IsUrl()
  @MaxLength(1000)
  url?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  publicationYear?: number;
}
