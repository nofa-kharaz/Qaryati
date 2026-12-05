import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import type { AuthRequest } from '../../auth/auth-request';
import { requestContext } from '../request-context';

// Runs after the guards, so request.user is already filled for protected routes
@Injectable()
export class RequestContextInterceptor implements NestInterceptor {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    const request = context
      .switchToHttp()
      .getRequest<Partial<AuthRequest>>();

    const userId = request.user?.userId ?? null;

    return new Observable((subscriber) => {
      requestContext.run({ userId }, () => {
        next.handle().subscribe(subscriber);
      });
    });
  }
}