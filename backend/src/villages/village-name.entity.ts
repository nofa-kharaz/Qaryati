
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import { Village } from './village.entity';

@Entity('village_names')
export class VillageName {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'village_id', type: 'bigint' })
  villageId: string;

  @Column({ type: 'varchar', length: 150 })
  name: string;

  @Column({ name: 'language_code', type: 'varchar', length: 10, nullable: true })
  languageCode: string | null;

  @Column({ name: 'name_type', type: 'varchar', length: 30 })
  nameType: string;

  @Column({ name: 'valid_from_year', type: 'int', nullable: true })
  validFromYear: number | null;

  @Column({ name: 'valid_to_year', type: 'int', nullable: true })
  validToYear: number | null;

  @Column({ name: 'reference_id', type: 'bigint', nullable: true })
  referenceId: string | null;

  @ManyToOne(() => Village, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'village_id' })
  village: Village;
}
