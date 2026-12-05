import { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';
import { ResponseCacheInterceptor } from './response-cache.interceptor';

describe('ResponseCacheInterceptor', () => {
  const originalEnabled = process.env.CACHE_ENABLED;
  const handle = jest.fn();
  const next: CallHandler = { handle };
  let interceptor: ResponseCacheInterceptor;

  const call = (method: string, path: string) => {
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({ method, path, originalUrl: path }),
        getResponse: () => ({ setHeader: jest.fn() }),
      }),
    } as unknown as ExecutionContext;

    return lastValueFrom(interceptor.intercept(context, next));
  };

  beforeEach(() => {
    delete process.env.CACHE_ENABLED;
    handle.mockReset();
    handle.mockImplementation(() => of('data'));
    interceptor = new ResponseCacheInterceptor();
  });

  afterAll(() => {
    if (originalEnabled === undefined) {
      delete process.env.CACHE_ENABLED;
    } else {
      process.env.CACHE_ENABLED = originalEnabled;
    }
  });

  it('should serve a repeated read from the cache', async () => {
    await call('GET', '/api/v1/villages');
    await call('GET', '/api/v1/villages');

    expect(handle).toHaveBeenCalledTimes(1);
  });

  it('should clear the cache after a write', async () => {
    await call('GET', '/api/v1/villages');
    await call('PATCH', '/api/v1/villages/1');
    await call('GET', '/api/v1/villages');

    expect(handle).toHaveBeenCalledTimes(3);
  });

  it('should never cache protected endpoints', async () => {
    await call('GET', '/api/v1/audit-logs');
    await call('GET', '/api/v1/audit-logs');

    expect(handle).toHaveBeenCalledTimes(2);
  });

  it('should be possible to turn the cache off', async () => {
    process.env.CACHE_ENABLED = 'false';

    await call('GET', '/api/v1/villages');
    await call('GET', '/api/v1/villages');

    expect(handle).toHaveBeenCalledTimes(2);
  });
});