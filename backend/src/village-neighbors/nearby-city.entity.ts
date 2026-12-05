import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('village_nearby_cities')
export class NearbyCity {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'village_id', type: 'bigint' })
  villageId: string;

  @Column({ name: 'name_ar', type: 'varchar', length: 150 })
  nameAr: string;

  @Column({ name: 'name_en', type: 'varchar', length: 150, nullable: true })
  nameEn: string | null;

  @Column({
    name: 'distance_km',
    type: 'decimal',
    precision: 6,
    scale: 2,
    nullable: true,
  })
  distanceKm: string | null;
}