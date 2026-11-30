import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.usersService.findByUsername(dto.username);
    const valid =
      user !== null && (await bcrypt.compare(dto.password, user.passwordHash));

    if (!user || !valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: user.id, username: user.username, role: user.role };
    return { accessToken: await this.jwtService.signAsync(payload) };
  }

  async me(userId: string) {
    const user = await this.usersService.findById(userId);
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    };
  }
}