import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { join } from 'path';
import { AppModule } from './app.module';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { PrismaService } from './prisma/prisma.service';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  // Serve uploaded dish images at /uploads/<file> (outside the /api prefix).
  app.useStaticAssets(join(process.cwd(), 'uploads'), { prefix: '/uploads/' });

  const apiPrefix = config.get<string>('apiPrefix') ?? 'api/v1';
  app.setGlobalPrefix(apiPrefix);

  // CORS — Next.js web + React Native mobile clients.
  app.enableCors({ origin: true, credentials: true });

  // Global request validation.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip unknown props
      forbidNonWhitelisted: true, // reject unknown props
      transform: true, // auto-cast to DTO types
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Consistent success envelope.
  app.useGlobalInterceptors(new TransformInterceptor());

  // Graceful DB shutdown.
  const prisma = app.get(PrismaService);
  await prisma.enableShutdownHooks(app);

  // Swagger / OpenAPI.
  const swaggerConfig = new DocumentBuilder()
    .setTitle('POS System API')
    .setDescription('SaaS POS backend for restaurants & teahouses')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup(`${apiPrefix}/docs`, app, document);

  const port = config.get<number>('port') ?? 3000;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`🚀 POS API → http://localhost:${port}/${apiPrefix}`);
  // eslint-disable-next-line no-console
  console.log(`📚 Swagger  → http://localhost:${port}/${apiPrefix}/docs`);
}

void bootstrap();
