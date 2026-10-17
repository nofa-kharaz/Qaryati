
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';

@Entity('villages')
export class Village {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'name_ar', type: 'varchar', length: 150 })
  nameAr: string;

  @Column({ name: 'name_en', type: 'varchar', length: 150, nullable: true })
  nameEn: string | null;

  @Column({ name: 'name_origin', type: 'text', nullable: true })
  nameOrigin: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'governorate_id', type: 'bigint' })
  governorateId: string;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  latitude: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  longitude: string | null;

  @Column({ name: 'location_description', type: 'text', nullable: true })
  locationDescription: string | null;

  @Column({ name: 'municipality_name', type: 'varchar', length: 150, nullable: true })
  municipalityName: string | null;

  @Column({ name: 'area_km2', type: 'decimal', precision: 10, scale: 2, nullable: true })
  areaKm2: string | null;

  @Column({ name: 'elevation_m', type: 'int', nullable: true })
  elevationM: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date | null;
}
