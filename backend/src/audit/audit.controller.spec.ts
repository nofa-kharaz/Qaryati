import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { AuditController } from './audit.controller';
import { AuditService } from './audit.service';
import { RolesGuard } from '../auth/roles.guard';
import { ROLES_KEY } from '../auth/roles.decorator';

describe('AuditController', () => {
  let controller: AuditController;

  const auditService = {
    findAll: jest.fn(),
    findByEntity: jest.fn(),
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [AuditController],
      providers: [{ provide: AuditService, useValue: auditService }],
    }).compile();
    controller = module.get(AuditController);
  });

  it('delegates findAll to the service', async () => {
    const page = { data: [], total: 0, page: 0, size: 10, totalPages: 0 };
    auditService.findAll.mockResolvedValue(page);
    const query = { page: 0, size: 10 } as any;

    await expect(controller.findAll(query)).resolves.toEqual(page);
    expect(auditService.findAll).toHaveBeenCalledWith(query);
  });

  it('delegates findByEntity to the service', async () => {
    auditService.findByEntity.mockResolvedValue({ data: [] });
    const pagination = { page: 0, size: 10 } as any;

    await controller.findByEntity(
      { entityType: 'villages', entityId: '5' },
      pagination,
    );
    expect(auditService.findByEntity).toHaveBeenCalledWith(
      'villages',
      '5',
      pagination,
    );
  });

  it('delegates findOne to the service', async () => {
    auditService.findOne.mockResolvedValue({ id: '9' });
    await controller.findOne({ id: '9' });
    expect(auditService.findOne).toHaveBeenCalledWith('9');
  });

  describe('admin-only protection', () => {
    const reflector = new Reflector();

    it('requires the admin role on the whole controller', () => {
      expect(Reflect.getMetadata(ROLES_KEY, AuditController)).toEqual([
        'admin',
      ]);
    });

    const ctxFor = (role: string, handler: (...args: any[]) => unknown) =>
      ({
        getHandler: () => handler,
        getClass: () => AuditController,
        switchToHttp: () => ({
          getRequest: () => ({ user: { userId: '1', role } }),
        }),
      }) as unknown as ExecutionContext;

    it('RolesGuard rejects a viewer with 403', () => {
      const guard = new RolesGuard(reflector);
      expect(() =>
        guard.canActivate(ctxFor('viewer', AuditController.prototype.findAll)),
      ).toThrow(ForbiddenException);
    });

    it('RolesGuard rejects an editor with 403', () => {
      const guard = new RolesGuard(reflector);
      expect(() =>
        guard.canActivate(ctxFor('editor', AuditController.prototype.findAll)),
      ).toThrow(ForbiddenException);
    });

    it('RolesGuard allows an admin', () => {
      const guard = new RolesGuard(reflector);
      expect(
        guard.canActivate(ctxFor('admin', AuditController.prototype.findAll)),
      ).toBe(true);
    });
  });
});