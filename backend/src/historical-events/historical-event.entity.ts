
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
} from 'typeorm';

@Entity('historical_events')
@Index(['villageId', 'startYear'])
export class HistoricalEvent {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'village_id', type: 'bigint' })
  villageId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'start_year', type: 'int', nullable: true })
  startYear: number | null;

  @Column({ name: 'end_year', type: 'int', nullable: true })
  endYear: number | null;

  @Column({
    name: 'period_label',
    type: 'varchar',
    length: 150,
    nullable: true,
  })
  periodLabel: string | null;

  @Column({ name: 'reference_id', type: 'bigint', nullable: true })
  referenceId: string | null;
}
