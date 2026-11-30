import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateIndustryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  type: string;

  @IsOptional()
  @IsString()
  description?: string;
}