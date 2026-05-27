import {
  ArgumentsHost,
  Catch,
  ConflictException,
  ExceptionFilter,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const httpException = this.toHttpException(exception);
    const statusCode = httpException.getStatus();
    const errorResponse = httpException.getResponse();
    const message =
      typeof errorResponse === 'object' &&
      errorResponse !== null &&
      'message' in errorResponse
        ? errorResponse.message
        : httpException.message;

    response.status(statusCode).json({
      statusCode,
      message,
      error: httpException.name.replace(/Exception$/, ''),
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }

  private toHttpException(exception: Prisma.PrismaClientKnownRequestError) {
    if (exception.code === 'P2025') {
      return new NotFoundException('Requested record was not found.');
    }

    if (exception.code === 'P2002') {
      return new ConflictException('A record with this value already exists.');
    }

    if (exception.code === 'P2003') {
      return new ConflictException(
        'This record is linked to existing data and cannot be changed.',
      );
    }

    return new ConflictException('Database request could not be completed.');
  }
}
