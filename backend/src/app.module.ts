import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PopulationModule } from './population/population.module';
import { ReferencesModule } from './references/references.module';
import { AuditModule } from './audit/audit.module';
import { VillagesModule } from './villages/villages.module';
import { GeocodingModule } from './geocoding/geocoding.module';
import { GovernoratesModule } from './governorates/governorates.module';
import { FacilitiesModule } from './facilities/facilities.module';
import { CropsModule } from './crops/crops.module';
import { VillageCropsModule } from './village-crops/village-crops.module';
import { HistoryModule } from './history/history.module';

import { HeritageModule } from './heritage/heritage.module';
import { IndustriesModule } from './industries/industries.module';
import { ReportsModule } from './reports/reports.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { HistoricalEventsModule } from './historical-events/historical-events.module';
import { LandmarksModule } from './landmarks/landmarks.module';
import { HistoricalSearchModule } from './historical-search/historical-search.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST'),
        port: Number(config.get<string>('DB_PORT')),
        username: config.get<string>('DB_USERNAME'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_NAME'),
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),

    PopulationModule,
    ReferencesModule,
    AuditModule,
    VillagesModule,

    GovernoratesModule,
    GeocodingModule,
    FacilitiesModule,
    CropsModule,
    VillageCropsModule,
    HistoryModule,
    HistoricalEventsModule,
    HeritageModule,

    LandmarksModule,
    HistoricalSearchModule,
    IndustriesModule,
    ReportsModule,
    UsersModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}