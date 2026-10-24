import { IsNotEmpty, IsOptional, IsString, IsNumberString } from 'class-validator';

export class CreateHistoryDto {
  @IsString()
  @IsNotEmpty()
  overview: string;

  @IsOptional()
  @IsNumberString()
  referenceId?: string;
}