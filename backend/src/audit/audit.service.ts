
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './audit.entity';
import { EntityManager } from 'typeorm';
export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE';

export interface CreateAuditLogData {
  actorId: string | null;
  entityType: string;
  entityId: string;
  action: AuditAction;
  changeDetails?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditRepository: Repository<AuditLog>,
  ) {}

async logChange(
  data: CreateAuditLogData,
  manager?: EntityManager,
): Promise<AuditLog> {
  const repository = manager
    ? manager.getRepository(AuditLog)
    : this.auditRepository;

  const auditLog = repository.create({
    actorId: data.actorId,
    entityType: data.entityType,
    entityId: data.entityId,
    action: data.action,
    changeDetails: data.changeDetails ?? null,
  });

  return repository.save(auditLog);
}


  // READ - Get all audit logs, newest first
  async findAll(): Promise<AuditLog[]> {
    return this.auditRepository.find({
      order: {
        changedAt: 'DESC',
        id: 'DESC',
      },
    });
  }

  // READ - Get logs for a specific record
  async findByEntity(
    entityType: string,
    entityId: string,
  ): Promise<AuditLog[]> {
    return this.auditRepository.find({
      where: {
        entityType,
        entityId,
      },
      order: {
        changedAt: 'DESC',
        id: 'DESC',
      },
    });
  }

  // READ - Get one audit log
  async findOne(id: string): Promise<AuditLog> {
    const log = await this.auditRepository.findOneBy({ id });

    if (!log) {
      throw new NotFoundException('Audit log not found');
    }

    return log;
  }
}
