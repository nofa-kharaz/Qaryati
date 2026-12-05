import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  findByUsername(username: string): Promise<User | null> {
    return this.usersRepository.findOneBy({ username });
  }
  // 
  hasAdmin(): Promise<boolean> {
    return this.usersRepository.existsBy({ role: 'admin' });
  }
  async findById(id: string): Promise<User> {
    const user = await this.usersRepository.findOneBy({ id });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async create(dto: CreateUserDto) {
    const existing = await this.usersRepository.find({
      where: [{ username: dto.username }, { email: dto.email }],
    });
    if (existing.length > 0) {
      throw new ConflictException('Username or email already exists');
    }

    const user = this.usersRepository.create({
      username: dto.username,
      email: dto.email,
      role: dto.role,
      passwordHash: await bcrypt.hash(dto.password, 10),
    });
    const saved = await this.usersRepository.save(user);

    return {
      id: saved.id,
      username: saved.username,
      email: saved.email,
      role: saved.role,
    };
  }
}