
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
} from 'typeorm';

@Entity('landmarks')
@Index(['villageId', 'type'])
export class Landmark {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'village_id', type: 'bigint' })
  villageId: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 50 })
  type: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({
    name: 'location_description',
    type: 'text',
    nullable: true,
  })
  locationDescription: string | null;

  @Column({
    name: 'reference_id',
    type: 'bigint',
    nullable: true,
  })
  referenceId: string | null;
}
