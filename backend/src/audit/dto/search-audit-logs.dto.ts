import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export const AUDIT_ACTIONS = ['CREATE', 'UPDATE', 'DELETE'] as const;

// فلاتر + pagination لـ GET /api/v1/audit-logs
export class SearchAuditLogsDto {
  @IsOptional()
  @Matches(/^[a-z_]+$/, {
    message: 'entityType must contain lowercase letters and underscores only',
  })
  @MaxLength(100)
  entityType?: string;

  @IsOptional()
  @Matches(/^[1-9]\d*$/, { message: 'actorId must be a positive integer' })
  actorId?: string;

  @IsOptional()
  @IsIn(AUDIT_ACTIONS)
  action?: (typeof AUDIT_ACTIONS)[number];

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  page: number = 0;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  size: number = 10;
}

// pagination فقط (لسجل كيان معيّن)
export class AuditPaginationDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  page: number = 0;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  size: number = 10;
}

// :entityType/:entityId
export class AuditEntityParamsDto {
  @Matches(/^[a-z_]+$/, {
    message: 'entityType must contain lowercase letters and underscores only',
  })
  @MaxLength(100)
  entityType: string;

  @Matches(/^[1-9]\d*$/, { message: 'entityId must be a positive integer' })
  entityId: string;
}

// :id
export class AuditIdParamDto {
  @Matches(/^[1-9]\d*$/, { message: 'id must be a positive integer' })
  id: string;
}