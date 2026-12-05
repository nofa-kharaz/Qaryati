import 'reflect-metadata';
import { config } from 'dotenv';
import { DataSource } from 'typeorm';
import { join } from 'path';

// Same order as the application: environment file first, then .env
config({
  path: [`.env.${process.env.NODE_ENV || 'development'}`, '.env'],
  quiet: true,
});

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  synchronize: false,
  migrations: [join(__dirname, 'database/migrations/*{.ts,.js}')],
});