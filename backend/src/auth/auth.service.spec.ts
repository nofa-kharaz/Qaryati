import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';

import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

describe('AuthService', () => {
  let service: AuthService;

  const mockUsersService = { findByUsername: jest.fn(), findById: jest.fn() };
  const mockJwtService = { signAsync: jest.fn() };
  const passwordHash = bcrypt.hashSync('Secret12345', 4);

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should return a token for valid credentials', async () => {
    mockUsersService.findByUsername.mockResolvedValue({
      id: '1',
      username: 'admin',
      role: 'admin',
      passwordHash,
    });
    mockJwtService.signAsync.mockResolvedValue('token123');

    const result = await service.login({
      username: 'admin',
      password: 'Secret12345',
    });

    expect(result).toEqual({ accessToken: 'token123' });
    expect(mockJwtService.signAsync).toHaveBeenCalledWith({
      sub: '1',
      username: 'admin',
      role: 'admin',
    });
  });

  it('should throw 401 for a wrong password', async () => {
    mockUsersService.findByUsername.mockResolvedValue({
      id: '1',
      username: 'admin',
      role: 'admin',
      passwordHash,
    });

    await expect(
      service.login({ username: 'admin', password: 'wrong-password' }),
    ).rejects.toThrow(UnauthorizedException);
    expect(mockJwtService.signAsync).not.toHaveBeenCalled();
  });

  it('should throw 401 for an unknown user', async () => {
    mockUsersService.findByUsername.mockResolvedValue(null);

    await expect(
      service.login({ username: 'nobody', password: 'Secret12345' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should not expose the password hash in me()', async () => {
    mockUsersService.findById.mockResolvedValue({
      id: '1',
      username: 'admin',
      email: 'admin@qaryati.local',
      role: 'admin',
      passwordHash,
    });

    const result = await service.me('1');

    expect(result).toEqual({
      id: '1',
      username: 'admin',
      email: 'admin@qaryati.local',
      role: 'admin',
    });
  });
});