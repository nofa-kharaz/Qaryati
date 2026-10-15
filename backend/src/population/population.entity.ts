
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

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
}
