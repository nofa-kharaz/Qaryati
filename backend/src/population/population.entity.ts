import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

export type PopulationStatus = 'PENDING' | 'VERIFIED' | 'DISPUTED';

@Entity('population_records')
export class Population {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'village_id', type: 'bigint' })
  villageId: string;

  @Column({ type: 'int' })
  year: number;

  @Column({ type: 'int' })
  population: number;

  @Column({ name: 'reference_id', type: 'bigint' })
  referenceId: string;

  @Column({ type: 'varchar', length: 20, default: 'PENDING' })
  status: PopulationStatus;

  @Column({ name: 'verified_by', type: 'bigint', nullable: true })
  verifiedBy: string | null;

  @Column({ name: 'verified_at', type: 'datetime', nullable: true })
  verifiedAt: Date | null;
}