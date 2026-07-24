import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';

interface ErrorBody {
  statusCode: number;
  message: string | string[];
  error: string;
  path: string;
  timestamp: string;
}

/**
 * Global exception filter — produces a single, predictable error shape for
 * the web/mobile clients and maps common Prisma errors to HTTP statuses.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { status, message, error } = this.resolve(exception);

    const body: ErrorBody = {
      statusCode: status,
      message,
      error,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `${request.method} ${request.url} -> ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(status).json(body);
  }

  private resolve(exception: unknown): {
    status: number;
    message: string | string[];
    error: string;
  } {
    if (exception instanceof HttpException) {
      const res = exception.getResponse();
      const message =
        typeof res === 'string'
          ? res
          : ((res as Record<string, unknown>).message as string | string[]);
      return {
        status: exception.getStatus(),
        message: message ?? exception.message,
        error: exception.name,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.resolvePrisma(exception);
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Ichki server xatosi',
      error: 'InternalServerError',
    };
  }

  private resolvePrisma(e: Prisma.PrismaClientKnownRequestError): {
    status: number;
    message: string;
    error: string;
  } {
    switch (e.code) {
      case 'P2002': // unique constraint
        return {
          status: HttpStatus.CONFLICT,
          message: `Bunday qiymat allaqachon mavjud: ${
            (e.meta?.target as string[])?.join(', ') ?? ''
          }`,
          error: 'UniqueConstraintViolation',
        };
      case 'P2025': // record not found
        return {
          status: HttpStatus.NOT_FOUND,
          message: 'Soʻralgan maʼlumot topilmadi',
          error: 'NotFound',
        };
      case 'P2003': // FK constraint
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Bogʻliq maʼlumot xato (foreign key)',
          error: 'ForeignKeyConstraint',
        };
      default:
        return {
          status: HttpStatus.BAD_REQUEST,
          message: `Maʼlumotlar bazasi xatosi (${e.code})`,
          error: 'DatabaseError',
        };
    }
  }
}
