import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Industry } from './industry.entity';
import { IndustriesController } from './industries.controller';
import { IndustriesService } from './industries.service';
import { VillagesModule } from '../villages/villages.module';

@Module({
  imports: [TypeOrmModule.forFeature([Industry]), VillagesModule],
  controllers: [IndustriesController],
  providers: [IndustriesService],
})
export class IndustriesModule {}