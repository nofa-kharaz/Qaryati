import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  const valid = {
    DB_HOST: 'localhost',
    DB_PORT: '3306',
    DB_USERNAME: 'root',
    DB_PASSWORD: 'secret',
    DB_NAME: 'qaryati',
    JWT_SECRET: 'short-dev-secret',
  };

  it('should accept a valid development setup', () => {
    expect(validateEnv(valid)).toEqual(valid);
  });

  it('should report a missing variable', () => {
    expect(() => validateEnv({ ...valid, DB_HOST: '' })).toThrow(
      'DB_HOST is required',
    );
  });

  it('should reject a wrong number', () => {
    expect(() => validateEnv({ ...valid, THROTTLE_LIMIT: 'abc' })).toThrow(
      'THROTTLE_LIMIT',
    );
  });

  it('should require a strong secret in production', () => {
    expect(() => validateEnv({ ...valid, NODE_ENV: 'production' })).toThrow(
      'JWT_SECRET',
    );
  });
});