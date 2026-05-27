import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express, { type Express, type Request, type Response } from 'express';
import { AppModule } from '../src/app.module';
import { configureApiApplication } from '../src/bootstrap';
import { PrismaExceptionFilter } from '../src/common/filters/prisma-exception.filter';

let serverPromise: Promise<Express> | undefined;

async function createServer() {
  const server = express();
  const app = await NestFactory.create(AppModule, new ExpressAdapter(server), {
    logger:
      process.env.NODE_ENV === 'production'
        ? ['error', 'warn', 'log']
        : ['error', 'warn', 'log', 'debug', 'verbose'],
  });

  configureApiApplication(app);
  app.useGlobalFilters(new PrismaExceptionFilter());
  await app.init();

  return server;
}

export default async function handler(request: Request, response: Response) {
  serverPromise ??= createServer();
  const server = await serverPromise;

  server(request, response);
}
