import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

// MySQL error number -> clean HTTP response (no SQL details leak to the client)
const DATABASE_ERRORS: Record<
  number,
  { statusCode: number; error: string; message: string }
> = {
  1048: {
    statusCode: HttpStatus.BAD_REQUEST,
    error: 'Bad Request',
    message: 'A required field is missing',
  },
  1062: {
    statusCode: HttpStatus.CONFLICT,
    error: 'Conflict',
    message: 'This record already exists',
  },
  1264: {
    statusCode: HttpStatus.BAD_REQUEST,
    error: 'Bad Request',
    message: 'A numeric value is out of range',
  },
  1406: {
    statusCode: HttpStatus.BAD_REQUEST,
    error: 'Bad Request',
    message: 'A value is too long',
  },
  1451: {
    statusCode: HttpStatus.CONFLICT,
    error: 'Conflict',
    message: 'This record is used by other records and cannot be deleted',
  },
  1452: {
    statusCode: HttpStatus.BAD_REQUEST,
    error: 'Bad Request',
    message: 'A referenced record does not exist',
  },
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    const requestId = req.headers['x-request-id'];
    let statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';
    let error = 'Internal Server Error';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
        error = exception.name;
      } else {
        const parsed = body as { message?: string | string[]; error?: string };
        message = parsed.message ?? exception.message;
        error = parsed.error ?? exception.name;
      }
    } else if (exception instanceof QueryFailedError) {
      const { errno } = exception.driverError as { errno?: number };
      const known = DATABASE_ERRORS[errno ?? 0];
      if (known) {
        ({ statusCode, error, message } = known);
      }
    }

    if (statusCode >= 500) {
      this.logger.error(
        `[${String(requestId)}] ${req.method} ${req.originalUrl}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    res.status(statusCode).json({
      statusCode,
      error,
      message,
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
      requestId: typeof requestId === 'string' ? requestId : undefined,
    });
  }
}