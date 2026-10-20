import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
} from 'typeorm';

@Entity('village_histories')
export class History {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'village_id', type: 'bigint', unique: true })
  villageId: string;

  @Column({ type: 'text' })
  overview: string;

  @Column({ name: 'reference_id', type: 'bigint', nullable: true })
  referenceId: string | null;
}