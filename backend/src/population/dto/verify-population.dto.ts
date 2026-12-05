import { IsIn } from 'class-validator';

export class VerifyPopulationDto {
  // DISPUTED is set by the system, not by hand
  @IsIn(['VERIFIED', 'PENDING'])
  status: 'VERIFIED' | 'PENDING';
}