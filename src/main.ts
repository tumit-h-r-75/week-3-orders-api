import 'dotenv/config';
import { VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { HttpErrorFilter } from './common/http-error.filter.js';
import { createValidationPipe } from './common/validation.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // /v1/orders, /v1/products ... a breaking change later goes to /v2 without
  // breaking apps that still call /v1
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new HttpErrorFilter());
  app.enableShutdownHooks();

  const config = new DocumentBuilder()
    .setTitle('Orders API')
    .setDescription(
      'Week 3 build: users, products and orders on PostgreSQL with Prisma. ' +
        'Orders are created in one transaction, lists are paginated, filtered and sorted. ' +
        'Every error has the shape { statusCode, error, message, details? }.',
    )
    .setVersion('1.0')
    .build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, config),
  );

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  console.log(`Orders API on http://localhost:${port}  (docs: /docs)`);
}
await bootstrap();
