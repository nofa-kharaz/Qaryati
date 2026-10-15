
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  // User who performed the action
  @Column({ name: 'actor_id', type: 'bigint', nullable: true })
  actorId: string | null;

  // Type of record (population, village, reference, etc.)
  @Column({ name: 'entity_type', type: 'varchar', length: 100 })
  entityType: string;

  // ID of the modified record
  @Column({ name: 'entity_id', type: 'bigint' })
  entityId: string;

  // CREATE, UPDATE, DELETE
  @Column({ type: 'varchar', length: 20 })
  action: string;

  // Time when the action happened
  @CreateDateColumn({ name: 'changed_at', type: 'timestamp' })
  changedAt: Date;

  // Details about the modification
  @Column({ name: 'change_details', type: 'json', nullable: true })
  changeDetails: Record<string, unknown> | null;
}
