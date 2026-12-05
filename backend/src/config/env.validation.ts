// Checked once at startup so a wrong configuration fails fast with a clear
// message instead of failing later during a request.
const ENVIRONMENTS = ['development', 'test', 'production'];

const REQUIRED = [
  'DB_HOST',
  'DB_PORT',
  'DB_USERNAME',
  'DB_PASSWORD',
  'DB_NAME',
  'JWT_SECRET',
];

const POSITIVE_INTEGERS = [
  'DB_PORT',
  'PORT',
  'JWT_EXPIRES_SECONDS',
  'THROTTLE_TTL_MS',
  'THROTTLE_LIMIT',
  'CACHE_TTL_MS',
  'GEOCODING_TIMEOUT_MS',
];

export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const errors: string[] = [];
  const read = (key: string) => {
    const value = config[key];
    return typeof value === 'string' || typeof value === 'number'
      ? String(value).trim()
      : '';
  };

  const environment = read('NODE_ENV') || 'development';

  if (!ENVIRONMENTS.includes(environment)) {
    errors.push(`NODE_ENV must be one of: ${ENVIRONMENTS.join(', ')}`);
  }

  for (const key of REQUIRED) {
    if (!read(key)) errors.push(`${key} is required`);
  }

  for (const key of POSITIVE_INTEGERS) {
    if (read(key) && !/^[1-9]\d*$/.test(read(key))) {
      errors.push(`${key} must be a positive integer`);
    }
  }

  const cache = read('CACHE_ENABLED');
  if (cache && cache !== 'true' && cache !== 'false') {
    errors.push('CACHE_ENABLED must be true or false');
  }

  // Placeholder or weak secrets are accepted only outside production
  if (environment === 'production') {
    if (read('JWT_SECRET').length < 32) {
      errors.push('JWT_SECRET must have at least 32 characters in production');
    }
    for (const key of ['JWT_SECRET', 'DB_PASSWORD', 'ADMIN_PASSWORD']) {
      if (read(key).includes('change_me')) {
        errors.push(`${key} still has the example value`);
      }
    }
  }

  if (errors.length > 0) {
    // Only variable names are reported, never their values
    throw new Error(`Invalid environment: ${errors.join('; ')}`);
  }

  return config;
}