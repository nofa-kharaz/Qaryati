
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Village } from './village.entity';
import { VillageName } from './village-name.entity';

import { VillagesController } from './villages.controller';
import { VillageNamesController } from './village-names.controller';

import { VillagesService } from './villages.service';
import { VillageNamesService } from './village-names.service';

@Module({
  imports: [TypeOrmModule.forFeature([Village, VillageName])],
  controllers: [VillagesController, VillageNamesController],
  providers: [VillagesService, VillageNamesService],
  exports: [VillagesService, VillageNamesService],
})
export class VillagesModule {}
