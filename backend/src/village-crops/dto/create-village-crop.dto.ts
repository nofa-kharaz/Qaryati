import { IsNotEmpty, IsNumberString, IsOptional, IsString } from 'class-validator';

export class CreateVillageCropDto {
  @IsNumberString()
  @IsNotEmpty()
  cropId: string;

  @IsOptional()
  @IsString()
  notes?: string;
}