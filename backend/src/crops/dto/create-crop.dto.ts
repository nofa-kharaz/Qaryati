import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateCropDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nameAr: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  nameEn?: string;
}