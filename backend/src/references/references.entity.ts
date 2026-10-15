
import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('references')
export class Reference {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  author: string | null;

  @Column({ name: 'source_type', type: 'varchar', length: 50 })
  sourceType: string;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  url: string | null;

  @Column({ name: 'publication_year', type: 'int', nullable: true })
  publicationYear: number | null;
}
