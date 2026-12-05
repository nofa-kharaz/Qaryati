import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import {
  AuditEntityParamsDto,
  AuditIdParamDto,
  AuditPaginationDto,
  SearchAuditLogsDto,
} from './dto/search-audit-logs.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

// سجل الـ audit للقراءة فقط وللـ admin فقط
@Controller('api/v1/audit-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  findAll(@Query() query: SearchAuditLogsDto) {
    return this.auditService.findAll(query);
  }

  // مثال: /api/v1/audit-logs/entity/villages/5
  @Get('entity/:entityType/:entityId')
  findByEntity(
    @Param() params: AuditEntityParamsDto,
    @Query() pagination: AuditPaginationDto,
  ) {
    return this.auditService.findByEntity(
      params.entityType,
      params.entityId,
      pagination,
    );
  }

  @Get(':id')
  findOne(@Param() params: AuditIdParamDto) {
    return this.auditService.findOne(params.id);
  }
}