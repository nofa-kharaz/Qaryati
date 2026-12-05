import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, of } from 'rxjs';
import { finalize, tap } from 'rxjs/operators';

// Only public read endpoints are listed here. Anything that depends on the
// logged-in user (auth, users, audit logs) must never be added.
const CACHEABLE: RegExp[] = [
  /^\/api\/v1\/villages(\/\d+)?\/?$/,
  /^\/api\/v1\/villages\/\d+\/(names|history|population|population\/trends|facilities|industries|crops|cities|nearby|landmarks|heritage|events)\/?$/,
  /^\/api\/v1\/governorates(\/\d+)?\/?$/,
  /^\/api\/v1\/crops(\/\d+(\/villages)?)?\/?$/,
  /^\/api\/v1\/references(\/\d+)?\/?$/,
  /^\/api\/v1\/reports\/top-crops\/?$/,
  /^\/api\/v1\/historical-search\/?$/,
];

const DEFAULT_TTL_MS = 60000;
const MAX_ENTRIES = 500;

// In-memory cache of successful responses. Any write clears all of it, which
// is simple and safe because reads are far more frequent than writes.
@Injectable()
export class ResponseCacheInterceptor implements NestInterceptor {
  private readonly entries = new Map<
    string,
    { expires: number; body: unknown }
  >();

  // Changes on every write, so a read that overlapped a write is not stored
  private generation = 0;

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    if (process.env.CACHE_ENABLED === 'false') return next.handle();

    const http = context.switchToHttp();
    const request = http.getRequest<Request>();

    if (request.method !== 'GET') {
      // Logging in does not change any cached data
      if (request.path.startsWith('/api/v1/auth')) return next.handle();
      return next.handle().pipe(finalize(() => this.clear()));
    }

    if (!CACHEABLE.some((pattern) => pattern.test(request.path))) {
      return next.handle();
    }

    const response = http.getResponse<Response>();
    const key = request.originalUrl;
    const entry = this.entries.get(key);

    if (entry && entry.expires > Date.now()) {
      response.setHeader('X-Cache', 'HIT');
      return of(entry.body);
    }

    response.setHeader('X-Cache', 'MISS');
    const generation = this.generation;

    return next.handle().pipe(
      tap((body) => {
        if (generation === this.generation) this.store(key, body);
      }),
    );
  }

  private store(key: string, body: unknown): void {
    this.entries.delete(key);

    // Keep memory bounded: drop the oldest entry
    if (this.entries.size >= MAX_ENTRIES) {
      this.entries.delete(this.entries.keys().next().value as string);
    }

    const ttl = Number(process.env.CACHE_TTL_MS || DEFAULT_TTL_MS);
    this.entries.set(key, { expires: Date.now() + ttl, body });
  }

  private clear(): void {
    this.generation++;
    this.entries.clear();
  }
}