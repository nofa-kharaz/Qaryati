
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
import { HistoryModule } from './history/history.module';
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
    HistoryModule,
    HistoricalEventsModule,
    LandmarksModule,
    HistoricalSearchModule,


  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
