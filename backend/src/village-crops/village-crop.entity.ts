import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('village_crops')
export class VillageCrop {
  @PrimaryColumn({ name: 'village_id', type: 'bigint' })
  villageId: string;

  @PrimaryColumn({ name: 'crop_id', type: 'bigint' })
  cropId: string;

  @Column({ type: 'text', nullable: true })
  notes: string | null;
}