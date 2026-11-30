
import {
  IsString,
  IsNotEmpty,
  IsIn,
  IsOptional,
  IsNumberString,
  MaxLength,
} from 'class-validator';

export class CreateHeritageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @IsString()
  @IsIn([
    'tradition',
    'craft',
    'food',
    'clothing',
    'folklore',
    'other',
  ])
  category: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsOptional()
  @IsNumberString()
  referenceId?: string;
}
