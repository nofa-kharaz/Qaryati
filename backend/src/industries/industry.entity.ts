import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('industries')
export class Industry {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ name: 'village_id', type: 'bigint' })
  villageId: string;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'varchar', length: 60 })
  type: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;
}