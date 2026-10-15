
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PopulationController } from './population.controller';
import { PopulationService } from './population.service';
import { Population } from './population.entity';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Population]),
    AuditModule,
  ],
  controllers: [PopulationController],
  providers: [PopulationService],
})
export class PopulationModule {}
