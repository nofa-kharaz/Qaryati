
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Governorate } from './governorate.entity';
import { GovernoratesService } from './governorates.service';
import { GovernoratesController } from './governorates.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Governorate])],
  controllers: [GovernoratesController],
  providers: [GovernoratesService],
  exports: [GovernoratesService],
})
export class GovernoratesModule {}
