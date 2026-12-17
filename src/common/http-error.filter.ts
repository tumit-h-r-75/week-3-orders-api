import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { STATUS_CODES } from 'node:http';
import type { Response } from 'express';
import { Prisma } from '../generated/prisma/client.js';
import type {
  ErrorResponseDto,
  FieldErrorDto,
} from './dto/error-response.dto.js';

/**
 * One place that decides what an error looks like:
 * { statusCode, error, message, details? }
 * Covers our own exceptions, validation errors, known Prisma errors and
 * anything unexpected (logged, answered as a plain 500).
 */
@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const body = this.toBody(exception);
    res.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown): ErrorResponseDto {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const response = exception.getResponse();
      if (typeof response === 'string') {
        return build(status, response);
      }
      const r = response as {
        message?: string | string[];
        details?: FieldErrorDto[];
      };
      const message = Array.isArray(r.message)
        ? r.message.join('; ')
        : (r.message ?? exception.message);
      return build(status, message, r.details);
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      switch (exception.code) {
        case 'P2002': // unique constraint
          return build(
            HttpStatus.CONFLICT,
            'A record with this value already exists',
          );
        case 'P2003': // foreign key
          return build(
            HttpStatus.CONFLICT,
            'Related record is missing or still in use',
          );
        case 'P2025': // record to update/delete not found
          return build(HttpStatus.NOT_FOUND, 'Record not found');
      }
    }

    this.logger.error(exception);
    return build(HttpStatus.INTERNAL_SERVER_ERROR, 'Internal server error');
  }
}

function build(
  statusCode: number,
  message: string,
  details?: FieldErrorDto[],
): ErrorResponseDto {
  const body: ErrorResponseDto = {
    statusCode,
    error: STATUS_CODES[statusCode] ?? 'Error',
    message,
  };
  if (details?.length) body.details = details;
  return body;
}
