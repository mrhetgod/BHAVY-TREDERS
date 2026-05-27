import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApiApplication } from './bootstrap';
import { PrismaExceptionFilter } from './common/filters/prisma-exception.filter';
import { PrismaService } from './prisma/prisma.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApiApplication(app);
  app.useGlobalFilters(new PrismaExceptionFilter());

  const prismaService = app.get(PrismaService);
  await prismaService.enableShutdownHooks(app);

  await app.listen(process.env.PORT ?? 4000, '0.0.0.0');
}

void bootstrap();
