
import {
  IsString,
  Matches,
} from 'class-validator';

export class AddVillageNeighborDto {
  @IsString()
  @Matches(/^[1-9]\d*$/)
  nearbyVillageId: string;
}
