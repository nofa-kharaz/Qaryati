import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('crops')
export class Crop {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'name_ar', type: 'varchar', length: 150, unique: true })
  nameAr: string;

  @Column({ name: 'name_en', type: 'varchar', length: 150, nullable: true })
  nameEn: string | null;
}