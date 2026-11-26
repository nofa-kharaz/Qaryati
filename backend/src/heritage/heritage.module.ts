
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Heritage } from './heritage.entity';
import { HeritageService } from './heritage.service';
import { HeritageController } from './heritage.controller';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Heritage]),
    AuditModule,
  ],
  controllers: [HeritageController],
  providers: [HeritageService],
  exports: [HeritageService],
})
export class HeritageModule {}
