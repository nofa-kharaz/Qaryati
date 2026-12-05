import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository, SelectQueryBuilder } from 'typeorm';
import { AuditLog } from './audit.entity';
import { getCurrentUserId } from '../common/request-context';
import {
  AuditPaginationDto,
  SearchAuditLogsDto,
} from './dto/search-audit-logs.dto';

export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE';

export interface CreateAuditLogData {
  actorId?: string | null;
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
      actorId: data.actorId ?? getCurrentUserId(),
      entityType: data.entityType,
      entityId: data.entityId,
      action: data.action,
      changeDetails: data.changeDetails ?? null,
    });

    return repository.save(auditLog);
  }

  // "2026-12-01" بتصير نهاية اليوم عشان `to` يشمل اليوم كامل
  private parseTo(to: string): Date {
    const date = new Date(to);
    if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      date.setUTCHours(23, 59, 59, 999);
    }
    return date;
  }

  private paginate(
    qb: SelectQueryBuilder<AuditLog>,
    page: number,
    size: number,
  ) {
    const safePage = Number.isInteger(page) && page >= 0 ? page : 0;
    const safeSize = Number.isInteger(size)
      ? Math.min(100, Math.max(1, size))
      : 10;

    qb.orderBy('audit.changed_at', 'DESC')
      .addOrderBy('audit.id', 'DESC')
      .skip(safePage * safeSize)
      .take(safeSize);

    return { safePage, safeSize };
  }

  // READ - كل السجلات (pagination + فلاتر)، الأحدث أول
  async findAll(query: SearchAuditLogsDto = new SearchAuditLogsDto()) {
    const { entityType, actorId, action, from, to, page, size } = query;

    const qb = this.auditRepository.createQueryBuilder('audit');

    if (entityType) {
      qb.andWhere('audit.entity_type = :entityType', { entityType });
    }
    if (actorId) {
      qb.andWhere('audit.actor_id = :actorId', { actorId });
    }
    if (action) {
      qb.andWhere('audit.action = :action', { action });
    }
    if (from) {
      qb.andWhere('audit.changed_at >= :from', { from: new Date(from) });
    }
    if (to) {
      qb.andWhere('audit.changed_at <= :to', { to: this.parseTo(to) });
    }

    const { safePage, safeSize } = this.paginate(qb, page, size);
    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page: safePage,
      size: safeSize,
      totalPages: Math.ceil(total / safeSize),
    };
  }

  // READ - سجل تغييرات كيان معيّن
  async findByEntity(
    entityType: string,
    entityId: string,
    pagination: AuditPaginationDto = new AuditPaginationDto(),
  ) {
    const qb = this.auditRepository
      .createQueryBuilder('audit')
      .where('audit.entity_type = :entityType', { entityType })
      .andWhere('audit.entity_id = :entityId', { entityId });

    const { safePage, safeSize } = this.paginate(
      qb,
      pagination.page,
      pagination.size,
    );
    const [data, total] = await qb.getManyAndCount();

    return {
      data,
      total,
      page: safePage,
      size: safeSize,
      totalPages: Math.ceil(total / safeSize),
    };
  }

  // READ - سجل واحد
  async findOne(id: string): Promise<AuditLog> {
    const log = await this.auditRepository.findOneBy({ id });

    if (!log) {
      throw new NotFoundException('Audit log not found');
    }

    return log;
  }
}