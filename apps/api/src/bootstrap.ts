import {
  ValidationPipe,
  VersioningType,
  type INestApplication,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { json, urlencoded, type Express, type RequestHandler } from 'express';
import helmet from 'helmet';

export function configureApiApplication(app: INestApplication) {
  const configService = app.get(ConfigService);
  const bodyLimit = configService.get<string>('API_BODY_LIMIT') ?? '1mb';
  const corsOrigins = (
    configService.get<string>('CORS_ORIGINS') ?? 'http://localhost:3000'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const trustProxyHops = configService.get<number>('TRUST_PROXY_HOPS') ?? 1;
  const enableSwagger = configService.get<boolean>('ENABLE_SWAGGER') ?? false;
  const enableHsts =
    process.env.NODE_ENV === 'production'
      ? (configService.get<boolean>('ENABLE_HSTS') ?? true)
      : false;
  const expressApp = app.getHttpAdapter().getInstance() as Express;

  expressApp.set('trust proxy', trustProxyHops);
  expressApp.disable('x-powered-by');
  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });
  app.use(
    helmet({
      hsts: enableHsts
        ? {
            maxAge: 15552000,
            includeSubDomains: true,
            preload: true,
          }
        : false,
    }) as RequestHandler,
  );
  expressApp.use(json({ limit: bodyLimit }));
  expressApp.use(
    urlencoded({
      extended: true,
      limit: bodyLimit,
      parameterLimit: 100,
    }),
  );
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  if (enableSwagger) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Bhavy Traders API')
      .setDescription(
        'Enterprise catalog, procurement, quotation, and operations API.',
      )
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup('api/docs', app, document);
  }
}
