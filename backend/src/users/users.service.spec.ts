
import { ConflictException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';

import { User } from './user.entity';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOneBy: jest.fn(),
    existsBy: jest.fn(),
  };

  const dto = {
    username: 'viewer1',
    email: 'viewer1@qaryati.local',
    password: 'Viewer12345',
    role: 'viewer',
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should create a user with a hashed password', async () => {
    mockRepository.find.mockResolvedValue([]);
    mockRepository.create.mockImplementation((u) => u);
    mockRepository.save.mockImplementation((u) =>
      Promise.resolve({ id: '1', ...u }),
    );

    const result = await service.create(dto);

    const created = mockRepository.create.mock.calls[0][0];

    expect(created.passwordHash).toBeDefined();
    expect(created.passwordHash).not.toBe(dto.password);

    expect(result).toEqual({
      id: '1',
      username: 'viewer1',
      email: 'viewer1@qaryati.local',
      role: 'viewer',
    });
  });

  it('should throw 409 when the username or email exists', async () => {
    mockRepository.find.mockResolvedValue([{ id: '1' }]);

    await expect(service.create(dto)).rejects.toThrow(ConflictException);

    expect(mockRepository.save).not.toHaveBeenCalled();
  });

  // New tests for hasAdmin()

  it('hasAdmin returns true when an admin exists', async () => {
    mockRepository.existsBy.mockResolvedValue(true);

    await expect(service.hasAdmin()).resolves.toBe(true);

    expect(mockRepository.existsBy).toHaveBeenCalledWith({
      role: 'admin',
    });
  });

  it('hasAdmin returns false when there is no admin', async () => {
    mockRepository.existsBy.mockResolvedValue(false);

    await expect(service.hasAdmin()).resolves.toBe(false);
  });
});
