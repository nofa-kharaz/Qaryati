import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from './users.service';

const MIN_PASSWORD_LENGTH = 12;

// بينشئ أول admin عند الإقلاع من قيم الـ .env
// ما بيعمل شي إذا في admin موجود، فإعادة التشغيل ما بتكرره
@Injectable()
export class AdminBootstrapService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminBootstrapService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly usersService: UsersService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.ensureAdmin();
    } catch (error) {
      // ما منوقع التطبيق بسبب هاد، وما منطبع كلمة السر أبداً
      this.logger.error(
        `Could not create the initial admin: ${(error as Error).message}`,
      );
    }
  }

  async ensureAdmin(): Promise<void> {
    if (await this.usersService.hasAdmin()) {
      this.logger.log('An admin already exists - skipping initial admin');
      return;
    }

    const username = this.config.get<string>('ADMIN_USERNAME')?.trim();
    const email = this.config.get<string>('ADMIN_EMAIL')?.trim();
    const password = this.config.get<string>('ADMIN_PASSWORD');

    if (!username || !email || !password) {
      this.logger.warn(
        'No admin exists and ADMIN_USERNAME / ADMIN_EMAIL / ADMIN_PASSWORD are not all set - skipping',
      );
      return;
    }

    if (
      password.length < MIN_PASSWORD_LENGTH ||
      password.startsWith('change_me')
    ) {
      this.logger.error(
        `ADMIN_PASSWORD is too weak (min ${MIN_PASSWORD_LENGTH} characters, not a placeholder) - admin not created`,
      );
      return;
    }

    // UsersService.create بيشفّر كلمة السر بـ bcrypt
    await this.usersService.create({
      username,
      email,
      password,
      role: 'admin',
    });

    this.logger.log(`Initial admin "${username}" created`);
  }
}