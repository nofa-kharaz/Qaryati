import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const reflector = { getAllAndOverride: jest.fn() };
  const guard = new RolesGuard(reflector as unknown as Reflector);

  const contextWith = (user: unknown) =>
    ({
      getHandler: () => null,
      getClass: () => null,
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should allow when no roles are required', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(contextWith({ role: 'viewer' }))).toBe(true);
  });

  it('should allow when the user role is permitted', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin', 'editor']);

    expect(guard.canActivate(contextWith({ role: 'editor' }))).toBe(true);
  });

  it('should throw 403 when the role is not permitted', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin', 'editor']);

    expect(() => guard.canActivate(contextWith({ role: 'viewer' }))).toThrow(
      ForbiddenException,
    );
  });

  it('should throw 403 when there is no user', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin']);

    expect(() => guard.canActivate(contextWith(undefined))).toThrow(
      ForbiddenException,
    );
  });
});