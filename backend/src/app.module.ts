import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { validateEnv } from './config/env.validation';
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
import { ListingModule } from './listing/listing.module';
import { RequestContextInterceptor } from './common/interceptors/request-context.interceptor';
import { ResponseCacheInterceptor } from './common/interceptors/response-cache.interceptor';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // The file of the current environment wins over the shared .env
      envFilePath: [`.env.${process.env.NODE_ENV || 'development'}`, '.env'],
      validate: validateEnv,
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

    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        {
          ttl: Number(config.get<string>('THROTTLE_TTL_MS') ?? 60000),
          limit: Number(config.get<string>('THROTTLE_LIMIT') ?? 100),
        },
      ],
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
    ListingModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestContextInterceptor,
    },
    { provide: APP_INTERCEPTOR, useClass: ResponseCacheInterceptor },
  ],
})
export class AppModule {}