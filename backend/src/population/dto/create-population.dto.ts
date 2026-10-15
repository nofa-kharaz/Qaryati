
import {
  IsInt,
  Min,
  Max,
  IsNumberString,
} from 'class-validator';

export class CreatePopulationDto {
  @IsInt()
  @Min(1800)
  @Max(2100)
  year: number;

  @IsInt()
  @Min(0)
  population: number;

  @IsNumberString()
  referenceId: string;
}
