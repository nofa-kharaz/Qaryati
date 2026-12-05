import { ConfigService } from '@nestjs/config';
import { AdminBootstrapService } from './admin-bootstrap.service';
import { UsersService } from './users.service';

describe('AdminBootstrapService', () => {
  const usersService = { hasAdmin: jest.fn(), create: jest.fn() };
  const env: Record<string, string | undefined> = {};
  const config = { get: (key: string) => env[key] } as unknown as ConfigService;

  let service: AdminBootstrapService;

  beforeEach(() => {
    jest.resetAllMocks();
    for (const k of Object.keys(env)) delete env[k];
    Object.assign(env, {
      ADMIN_USERNAME: 'admin',
      ADMIN_EMAIL: 'admin@qaryati.local',
      ADMIN_PASSWORD: 'Str0ng-Password-123',
    });
    service = new AdminBootstrapService(
      config,
      usersService as unknown as UsersService,
    );
  });

  it('creates the admin from env values when none exists', async () => {
    usersService.hasAdmin.mockResolvedValue(false);

    await service.ensureAdmin();

    expect(usersService.create).toHaveBeenCalledWith({
      username: 'admin',
      email: 'admin@qaryati.local',
      password: 'Str0ng-Password-123',
      role: 'admin',
    });
  });

  it('does not create a second admin if one already exists', async () => {
    usersService.hasAdmin.mockResolvedValue(true);

    await service.ensureAdmin();

    expect(usersService.create).not.toHaveBeenCalled();
  });

  it('skips when env variables are missing', async () => {
    usersService.hasAdmin.mockResolvedValue(false);
    delete env.ADMIN_PASSWORD;

    await service.ensureAdmin();

    expect(usersService.create).not.toHaveBeenCalled();
  });

  it('refuses a short or placeholder password', async () => {
    usersService.hasAdmin.mockResolvedValue(false);

    env.ADMIN_PASSWORD = 'short';
    await service.ensureAdmin();
    env.ADMIN_PASSWORD = 'change_me_please_123';
    await service.ensureAdmin();

    expect(usersService.create).not.toHaveBeenCalled();
  });

  it('does not throw if creation fails (app must still start)', async () => {
    usersService.hasAdmin.mockResolvedValue(false);
    usersService.create.mockRejectedValue(
      new Error('Username or email already exists'),
    );

    await expect(service.onApplicationBootstrap()).resolves.toBeUndefined();
  });
});