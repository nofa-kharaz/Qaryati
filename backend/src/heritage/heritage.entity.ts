
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
} from 'typeorm';

@Entity('heritage_items')
@Index('IDX_heritage_items_village_category', ['villageId', 'category'])
export class Heritage {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'village_id', type: 'bigint' })
  villageId: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 50 })
  category: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'reference_id', type: 'bigint', nullable: true })
  referenceId: string | null;
}
