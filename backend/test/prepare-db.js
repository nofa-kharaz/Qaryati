// Recreates the test database and runs all migrations before the tests
const { execSync } = require('node:child_process');
const mysql = require('mysql2/promise');
const { config } = require('dotenv');

process.env.NODE_ENV = 'test';
config({ path: '.env.test', override: true, quiet: true });

async function main() {
  const name = process.env.DB_NAME ?? '';

  // Safety check: this script drops the database
  if (!/^[A-Za-z0-9_]+_test$/.test(name)) {
    throw new Error('DB_NAME in .env.test must end with _test');
  }

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
  });

  await connection.query(`DROP DATABASE IF EXISTS \`${name}\``);
  await connection.query(
    `CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await connection.end();

  execSync('npm run migration:run', { stdio: 'inherit', env: process.env });
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});