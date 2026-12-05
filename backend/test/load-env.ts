import { config } from 'dotenv';

// Integration tests always use the test database, whatever the shell contains
process.env.NODE_ENV = 'test';
config({ path: '.env.test', override: true, quiet: true });