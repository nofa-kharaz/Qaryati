import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { VillageCrop } from './village-crop.entity';
import { VillageCropsController } from './village-crops.controller';
import { VillageCropsSearchController } from './village-crops-search.controller';
import { VillageCropsService } from './village-crops.service';
import { VillagesModule } from '../villages/villages.module';
import { CropsModule } from '../crops/crops.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([VillageCrop]),
    VillagesModule,
    CropsModule,
    AuditModule,
  ],
  controllers: [VillageCropsController, VillageCropsSearchController],
  providers: [VillageCropsService],
})
export class VillageCropsModule {}